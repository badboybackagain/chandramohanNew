from fastapi import FastAPI, APIRouter, HTTPException, Depends, UploadFile, File, Form, Query
from fastapi.staticfiles import StaticFiles
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
from PIL import Image
import io
import aiofiles
import httpx
import bcrypt
from jose import jwt, JWTError
import hashlib

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Settings
SECRET_KEY = os.environ.get('SECRET_KEY', 'artist-gallery-secret-key-2024')
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24  # 24 hours

# Webhook URL (placeholder)
WEBHOOK_URL = os.environ.get('WEBHOOK_URL', 'https://your-n8n-webhook-url.com/webhook')

# Create the main app
app = FastAPI(title="Artist Gallery API")

# Create routers
api_router = APIRouter(prefix="/api")
security = HTTPBearer()

# Configure logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# ===================== MODELS =====================

class CategoryBase(BaseModel):
    name: str
    description: Optional[str] = None

class CategoryCreate(CategoryBase):
    pass

class Category(CategoryBase):
    model_config = ConfigDict(extra="ignore")
    id: str
    created_at: str
    painting_count: int = 0
    thumbnail: Optional[str] = None

class MediumBase(BaseModel):
    name: str
    description: Optional[str] = None

class MediumCreate(MediumBase):
    pass

class Medium(MediumBase):
    model_config = ConfigDict(extra="ignore")
    id: str
    created_at: str

class PaintingBase(BaseModel):
    code_no: str
    medium_id: str
    width: float
    height: float
    category_id: str
    title: Optional[str] = None

class PaintingCreate(PaintingBase):
    pass

class Painting(PaintingBase):
    model_config = ConfigDict(extra="ignore")
    id: str
    image_original: str
    image_thumbnail: str
    image_grid: str
    image_detail: str
    created_at: str
    medium_name: Optional[str] = None
    category_name: Optional[str] = None

class EnquiryBase(BaseModel):
    name: str
    email: str
    whatsapp_number: str
    message: str
    painting_id: str

class EnquiryCreate(EnquiryBase):
    pass

class Enquiry(EnquiryBase):
    model_config = ConfigDict(extra="ignore")
    id: str
    created_at: str
    painting_code: Optional[str] = None
    painting_title: Optional[str] = None

class AdminLogin(BaseModel):
    username: str
    password: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"

class DashboardStats(BaseModel):
    total_categories: int
    total_mediums: int
    total_paintings: int
    total_enquiries: int
    recent_enquiries: List[Enquiry]

# ===================== AUTH FUNCTIONS =====================

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None):
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + (expires_delta or timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES))
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)

async def verify_token(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        payload = jwt.decode(credentials.credentials, SECRET_KEY, algorithms=[ALGORITHM])
        username: str = payload.get("sub")
        if username is None:
            raise HTTPException(status_code=401, detail="Invalid token")
        return username
    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid token")

# ===================== IMAGE PROCESSING =====================

CACHE_DIR = ROOT_DIR / "cache" / "images"
UPLOAD_DIR = ROOT_DIR / "uploads"
CACHE_DIR.mkdir(parents=True, exist_ok=True)
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

IMAGE_SIZES = {
    "thumbnail": (300, 300),
    "grid": (600, 600),
    "detail": (1200, 1200),
}

def get_image_hash(content: bytes) -> str:
    return hashlib.md5(content).hexdigest()

async def process_and_cache_image(file_content: bytes, filename: str) -> dict:
    """Process image and create cached versions"""
    image_hash = get_image_hash(file_content)
    ext = Path(filename).suffix.lower() or ".jpg"
    
    # Open image
    img = Image.open(io.BytesIO(file_content))
    if img.mode in ('RGBA', 'P'):
        img = img.convert('RGB')
    
    paths = {}
    
    # Save original (optimized)
    original_name = f"{image_hash}_original{ext}"
    original_path = CACHE_DIR / original_name
    if not original_path.exists():
        img_optimized = img.copy()
        img_optimized.save(original_path, "JPEG", quality=85, optimize=True)
    paths["original"] = f"/api/images/{original_name}"
    
    # Create sized versions
    for size_name, dimensions in IMAGE_SIZES.items():
        sized_name = f"{image_hash}_{size_name}.jpg"
        sized_path = CACHE_DIR / sized_name
        
        if not sized_path.exists():
            img_copy = img.copy()
            img_copy.thumbnail(dimensions, Image.Resampling.LANCZOS)
            img_copy.save(sized_path, "JPEG", quality=80, optimize=True)
        
        paths[size_name] = f"/api/images/{sized_name}"
    
    return paths

# ===================== ROOT ENDPOINT =====================

@api_router.get("/")
async def root():
    return {"message": "Artist Gallery API", "status": "running"}

# ===================== AUTH ROUTES =====================

@api_router.post("/auth/login", response_model=TokenResponse)
async def login(credentials: AdminLogin):
    # Check if admin exists
    admin = await db.admins.find_one({"username": credentials.username}, {"_id": 0})
    
    if not admin:
        # Create default admin on first login attempt
        if credentials.username == "admin" and credentials.password == "admin123":
            hashed = bcrypt.hashpw("admin123".encode(), bcrypt.gensalt())
            await db.admins.insert_one({
                "id": str(uuid.uuid4()),
                "username": "admin",
                "password": hashed.decode(),
                "created_at": datetime.now(timezone.utc).isoformat()
            })
            token = create_access_token({"sub": "admin"})
            return TokenResponse(access_token=token)
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    if not bcrypt.checkpw(credentials.password.encode(), admin["password"].encode()):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    token = create_access_token({"sub": admin["username"]})
    return TokenResponse(access_token=token)

@api_router.get("/auth/verify")
async def verify_auth(username: str = Depends(verify_token)):
    return {"valid": True, "username": username}

# ===================== CATEGORY ROUTES =====================

@api_router.get("/categories", response_model=List[Category])
async def get_categories():
    categories = await db.categories.find({}, {"_id": 0}).to_list(100)
    
    # Get painting counts and thumbnails
    for cat in categories:
        count = await db.paintings.count_documents({"category_id": cat["id"]})
        cat["painting_count"] = count
        
        # Get latest painting for thumbnail
        latest = await db.paintings.find_one(
            {"category_id": cat["id"]},
            {"_id": 0, "image_thumbnail": 1},
            sort=[("created_at", -1)]
        )
        cat["thumbnail"] = latest["image_thumbnail"] if latest else None
    
    return categories

@api_router.get("/categories/{category_id}", response_model=Category)
async def get_category(category_id: str):
    category = await db.categories.find_one({"id": category_id}, {"_id": 0})
    if not category:
        raise HTTPException(status_code=404, detail="Category not found")
    
    count = await db.paintings.count_documents({"category_id": category_id})
    category["painting_count"] = count
    
    latest = await db.paintings.find_one(
        {"category_id": category_id},
        {"_id": 0, "image_thumbnail": 1},
        sort=[("created_at", -1)]
    )
    category["thumbnail"] = latest["image_thumbnail"] if latest else None
    
    return category

@api_router.post("/categories", response_model=Category)
async def create_category(data: CategoryCreate, _: str = Depends(verify_token)):
    category = {
        "id": str(uuid.uuid4()),
        "name": data.name,
        "description": data.description,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.categories.insert_one(category)
    category.pop("_id", None)
    category["painting_count"] = 0
    category["thumbnail"] = None
    return category

@api_router.put("/categories/{category_id}", response_model=Category)
async def update_category(category_id: str, data: CategoryCreate, _: str = Depends(verify_token)):
    result = await db.categories.update_one(
        {"id": category_id},
        {"$set": {"name": data.name, "description": data.description}}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Category not found")
    return await get_category(category_id)

@api_router.delete("/categories/{category_id}")
async def delete_category(category_id: str, _: str = Depends(verify_token)):
    # Check if paintings exist in this category
    painting_count = await db.paintings.count_documents({"category_id": category_id})
    if painting_count > 0:
        raise HTTPException(status_code=400, detail="Cannot delete category with paintings")
    
    result = await db.categories.delete_one({"id": category_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Category not found")
    return {"message": "Category deleted"}

# ===================== MEDIUM ROUTES =====================

@api_router.get("/mediums", response_model=List[Medium])
async def get_mediums():
    mediums = await db.mediums.find({}, {"_id": 0}).to_list(100)
    return mediums

@api_router.get("/mediums/{medium_id}", response_model=Medium)
async def get_medium(medium_id: str):
    medium = await db.mediums.find_one({"id": medium_id}, {"_id": 0})
    if not medium:
        raise HTTPException(status_code=404, detail="Medium not found")
    return medium

@api_router.post("/mediums", response_model=Medium)
async def create_medium(data: MediumCreate, _: str = Depends(verify_token)):
    medium = {
        "id": str(uuid.uuid4()),
        "name": data.name,
        "description": data.description,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.mediums.insert_one(medium)
    medium.pop("_id", None)
    return medium

@api_router.put("/mediums/{medium_id}", response_model=Medium)
async def update_medium(medium_id: str, data: MediumCreate, _: str = Depends(verify_token)):
    result = await db.mediums.update_one(
        {"id": medium_id},
        {"$set": {"name": data.name, "description": data.description}}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Medium not found")
    return await get_medium(medium_id)

@api_router.delete("/mediums/{medium_id}")
async def delete_medium(medium_id: str, _: str = Depends(verify_token)):
    # Check if paintings use this medium
    painting_count = await db.paintings.count_documents({"medium_id": medium_id})
    if painting_count > 0:
        raise HTTPException(status_code=400, detail="Cannot delete medium used by paintings")
    
    result = await db.mediums.delete_one({"id": medium_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Medium not found")
    return {"message": "Medium deleted"}

# ===================== PAINTING ROUTES =====================

@api_router.get("/paintings", response_model=List[Painting])
async def get_paintings(
    category_id: Optional[str] = Query(None),
    medium_id: Optional[str] = Query(None),
    min_width: Optional[float] = Query(None),
    max_width: Optional[float] = Query(None),
    min_height: Optional[float] = Query(None),
    max_height: Optional[float] = Query(None),
    sort_by: str = Query("created_at"),
    sort_order: str = Query("desc"),
    limit: int = Query(100),
    skip: int = Query(0)
):
    query = {}
    if category_id:
        query["category_id"] = category_id
    if medium_id:
        query["medium_id"] = medium_id
    if min_width:
        query["width"] = {"$gte": min_width}
    if max_width:
        query.setdefault("width", {})["$lte"] = max_width
    if min_height:
        query["height"] = {"$gte": min_height}
    if max_height:
        query.setdefault("height", {})["$lte"] = max_height
    
    sort_direction = -1 if sort_order == "desc" else 1
    
    paintings = await db.paintings.find(query, {"_id": 0}).sort(sort_by, sort_direction).skip(skip).limit(limit).to_list(limit)
    
    # Add medium and category names
    for p in paintings:
        medium = await db.mediums.find_one({"id": p.get("medium_id")}, {"_id": 0, "name": 1})
        category = await db.categories.find_one({"id": p.get("category_id")}, {"_id": 0, "name": 1})
        p["medium_name"] = medium["name"] if medium else None
        p["category_name"] = category["name"] if category else None
    
    return paintings

@api_router.get("/paintings/{painting_id}", response_model=Painting)
async def get_painting(painting_id: str):
    painting = await db.paintings.find_one({"id": painting_id}, {"_id": 0})
    if not painting:
        raise HTTPException(status_code=404, detail="Painting not found")
    
    medium = await db.mediums.find_one({"id": painting.get("medium_id")}, {"_id": 0, "name": 1})
    category = await db.categories.find_one({"id": painting.get("category_id")}, {"_id": 0, "name": 1})
    painting["medium_name"] = medium["name"] if medium else None
    painting["category_name"] = category["name"] if category else None
    
    return painting

@api_router.get("/paintings/related/{painting_id}", response_model=List[Painting])
async def get_related_paintings(painting_id: str, limit: int = 10):
    painting = await db.paintings.find_one({"id": painting_id}, {"_id": 0, "category_id": 1})
    if not painting:
        raise HTTPException(status_code=404, detail="Painting not found")
    
    # Get random paintings from same category excluding current
    pipeline = [
        {"$match": {"category_id": painting["category_id"], "id": {"$ne": painting_id}}},
        {"$sample": {"size": limit}},
        {"$project": {"_id": 0}}
    ]
    related = await db.paintings.aggregate(pipeline).to_list(limit)
    
    for p in related:
        medium = await db.mediums.find_one({"id": p.get("medium_id")}, {"_id": 0, "name": 1})
        category = await db.categories.find_one({"id": p.get("category_id")}, {"_id": 0, "name": 1})
        p["medium_name"] = medium["name"] if medium else None
        p["category_name"] = category["name"] if category else None
    
    return related

@api_router.post("/paintings", response_model=Painting)
async def create_painting(
    code_no: str = Form(...),
    medium_id: str = Form(...),
    width: float = Form(...),
    height: float = Form(...),
    category_id: str = Form(...),
    title: Optional[str] = Form(None),
    image: UploadFile = File(...),
    _: str = Depends(verify_token)
):
    # Check if code_no is unique
    existing = await db.paintings.find_one({"code_no": code_no})
    if existing:
        raise HTTPException(status_code=400, detail="Painting code already exists")
    
    # Verify category and medium exist
    category = await db.categories.find_one({"id": category_id})
    if not category:
        raise HTTPException(status_code=400, detail="Category not found")
    
    medium = await db.mediums.find_one({"id": medium_id})
    if not medium:
        raise HTTPException(status_code=400, detail="Medium not found")
    
    # Process image
    content = await image.read()
    image_paths = await process_and_cache_image(content, image.filename)
    
    painting = {
        "id": str(uuid.uuid4()),
        "code_no": code_no,
        "title": title,
        "medium_id": medium_id,
        "width": width,
        "height": height,
        "category_id": category_id,
        "image_original": image_paths["original"],
        "image_thumbnail": image_paths["thumbnail"],
        "image_grid": image_paths["grid"],
        "image_detail": image_paths["detail"],
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.paintings.insert_one(painting)
    painting.pop("_id", None)
    painting["medium_name"] = medium["name"]
    painting["category_name"] = category["name"]
    
    return painting

@api_router.put("/paintings/{painting_id}", response_model=Painting)
async def update_painting(
    painting_id: str,
    code_no: str = Form(...),
    medium_id: str = Form(...),
    width: float = Form(...),
    height: float = Form(...),
    category_id: str = Form(...),
    title: Optional[str] = Form(None),
    image: Optional[UploadFile] = File(None),
    _: str = Depends(verify_token)
):
    existing = await db.paintings.find_one({"id": painting_id})
    if not existing:
        raise HTTPException(status_code=404, detail="Painting not found")
    
    # Check if code_no is unique (excluding current)
    code_exists = await db.paintings.find_one({"code_no": code_no, "id": {"$ne": painting_id}})
    if code_exists:
        raise HTTPException(status_code=400, detail="Painting code already exists")
    
    update_data = {
        "code_no": code_no,
        "title": title,
        "medium_id": medium_id,
        "width": width,
        "height": height,
        "category_id": category_id
    }
    
    if image:
        content = await image.read()
        image_paths = await process_and_cache_image(content, image.filename)
        update_data.update({
            "image_original": image_paths["original"],
            "image_thumbnail": image_paths["thumbnail"],
            "image_grid": image_paths["grid"],
            "image_detail": image_paths["detail"]
        })
    
    await db.paintings.update_one({"id": painting_id}, {"$set": update_data})
    return await get_painting(painting_id)

@api_router.delete("/paintings/{painting_id}")
async def delete_painting(painting_id: str, _: str = Depends(verify_token)):
    result = await db.paintings.delete_one({"id": painting_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Painting not found")
    return {"message": "Painting deleted"}

# ===================== ENQUIRY ROUTES =====================

@api_router.get("/enquiries", response_model=List[Enquiry])
async def get_enquiries(_: str = Depends(verify_token)):
    enquiries = await db.enquiries.find({}, {"_id": 0}).sort("created_at", -1).to_list(1000)
    
    for e in enquiries:
        painting = await db.paintings.find_one({"id": e.get("painting_id")}, {"_id": 0, "code_no": 1, "title": 1})
        if painting:
            e["painting_code"] = painting.get("code_no")
            e["painting_title"] = painting.get("title")
    
    return enquiries

@api_router.post("/enquiries", response_model=Enquiry)
async def create_enquiry(data: EnquiryCreate):
    # Verify painting exists
    painting = await db.paintings.find_one({"id": data.painting_id}, {"_id": 0})
    if not painting:
        raise HTTPException(status_code=400, detail="Painting not found")
    
    enquiry = {
        "id": str(uuid.uuid4()),
        "name": data.name,
        "email": data.email,
        "whatsapp_number": data.whatsapp_number,
        "message": data.message,
        "painting_id": data.painting_id,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.enquiries.insert_one(enquiry)
    
    # Trigger webhook (async, don't wait)
    try:
        webhook_payload = {
            "enquiry_id": enquiry["id"],
            "name": data.name,
            "email": data.email,
            "whatsapp_number": data.whatsapp_number,
            "message": data.message,
            "painting": {
                "id": painting["id"],
                "code_no": painting.get("code_no"),
                "title": painting.get("title"),
                "medium_id": painting.get("medium_id"),
                "category_id": painting.get("category_id"),
                "size": f"{painting.get('width')} x {painting.get('height')} inches"
            },
            "timestamp": enquiry["created_at"]
        }
        async with httpx.AsyncClient() as http_client:
            await http_client.post(WEBHOOK_URL, json=webhook_payload, timeout=5.0)
    except Exception as e:
        logger.warning(f"Webhook failed: {e}")
    
    enquiry.pop("_id", None)
    enquiry["painting_code"] = painting.get("code_no")
    enquiry["painting_title"] = painting.get("title")
    
    return enquiry

# ===================== DASHBOARD ROUTES =====================

@api_router.get("/dashboard/stats", response_model=DashboardStats)
async def get_dashboard_stats(_: str = Depends(verify_token)):
    total_categories = await db.categories.count_documents({})
    total_mediums = await db.mediums.count_documents({})
    total_paintings = await db.paintings.count_documents({})
    total_enquiries = await db.enquiries.count_documents({})
    
    recent_enquiries = await db.enquiries.find({}, {"_id": 0}).sort("created_at", -1).limit(5).to_list(5)
    
    for e in recent_enquiries:
        painting = await db.paintings.find_one({"id": e.get("painting_id")}, {"_id": 0, "code_no": 1, "title": 1})
        if painting:
            e["painting_code"] = painting.get("code_no")
            e["painting_title"] = painting.get("title")
    
    return DashboardStats(
        total_categories=total_categories,
        total_mediums=total_mediums,
        total_paintings=total_paintings,
        total_enquiries=total_enquiries,
        recent_enquiries=recent_enquiries
    )

# ===================== STATIC FILES =====================

from fastapi.responses import FileResponse

@api_router.get("/images/{filename}")
async def serve_image(filename: str):
    file_path = CACHE_DIR / filename
    if not file_path.exists():
        raise HTTPException(status_code=404, detail="Image not found")
    return FileResponse(file_path, media_type="image/jpeg")

# ===================== APP SETUP =====================

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
