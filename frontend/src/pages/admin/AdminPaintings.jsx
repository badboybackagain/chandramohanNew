import React, { useState, useEffect, useRef } from "react";
import axios from "axios";
import { API, useAuth } from "../../App";
import { toast } from "sonner";
import AdminLayout from "../../components/AdminLayout";
import { Card, CardContent } from "../../components/ui/card";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { Label } from "../../components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "../../components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../../components/ui/table";
import { Plus, Pencil, Trash2, Upload, X } from "lucide-react";

const AdminPaintings = () => {
  const { token } = useAuth();
  const [paintings, setPaintings] = useState([]);
  const [categories, setCategories] = useState([]);
  const [mediums, setMediums] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingPainting, setEditingPainting] = useState(null);
  const [formData, setFormData] = useState({
    code_no: "",
    title: "",
    medium_id: "",
    category_id: "",
    width: "",
    height: ""
  });
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef(null);

  const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

  const fetchData = async () => {
    try {
      const [paintingsRes, categoriesRes, mediumsRes] = await Promise.all([
        axios.get(`${API}/paintings`),
        axios.get(`${API}/categories`),
        axios.get(`${API}/mediums`)
      ]);
      setPaintings(paintingsRes.data);
      setCategories(categoriesRes.data);
      setMediums(mediumsRes.data);
    } catch (error) {
      toast.error("Failed to load data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const openDialog = (painting = null) => {
    if (painting) {
      setEditingPainting(painting);
      setFormData({
        code_no: painting.code_no,
        title: painting.title || "",
        medium_id: painting.medium_id,
        category_id: painting.category_id,
        width: painting.width.toString(),
        height: painting.height.toString()
      });
      setImagePreview(`${BACKEND_URL}${painting.image_thumbnail}`);
    } else {
      setEditingPainting(null);
      setFormData({
        code_no: "",
        title: "",
        medium_id: "",
        category_id: "",
        width: "",
        height: ""
      });
      setImagePreview(null);
    }
    setImageFile(null);
    setDialogOpen(true);
  };

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!editingPainting && !imageFile) {
      toast.error("Please select an image");
      return;
    }

    setSaving(true);

    try {
      const data = new FormData();
      data.append("code_no", formData.code_no);
      data.append("title", formData.title);
      data.append("medium_id", formData.medium_id);
      data.append("category_id", formData.category_id);
      data.append("width", formData.width);
      data.append("height", formData.height);
      
      if (imageFile) {
        data.append("image", imageFile);
      }

      if (editingPainting) {
        await axios.put(`${API}/paintings/${editingPainting.id}`, data, {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "multipart/form-data"
          }
        });
        toast.success("Painting updated");
      } else {
        await axios.post(`${API}/paintings`, data, {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "multipart/form-data"
          }
        });
        toast.success("Painting created");
      }
      setDialogOpen(false);
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || "Failed to save painting");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this painting?")) return;

    try {
      await axios.delete(`${API}/paintings/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success("Painting deleted");
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || "Failed to delete painting");
    }
  };

  return (
    <AdminLayout title="Paintings">
      <div className="space-y-6">
        {/* Header Actions */}
        <div className="flex justify-end">
          <Button
            onClick={() => openDialog()}
            className="btn-primary gap-2"
            data-testid="add-painting-btn"
          >
            <Plus size={18} />
            Add Painting
          </Button>
        </div>

        {/* Paintings Table */}
        <Card className="border-[#E0E0D8]">
          <CardContent className="p-0">
            {loading ? (
              <div className="flex items-center justify-center py-20">
                <div className="animate-spin w-8 h-8 border-2 border-[#3A4D39] border-t-transparent rounded-full"></div>
              </div>
            ) : paintings.length === 0 ? (
              <div className="text-center py-20">
                <p className="text-[#9A9A90]">No paintings yet</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Image</TableHead>
                      <TableHead>Code</TableHead>
                      <TableHead>Title</TableHead>
                      <TableHead>Medium</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead>Size</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paintings.map((painting) => (
                      <TableRow key={painting.id} data-testid={`painting-row-${painting.id}`}>
                        <TableCell>
                          <img
                            src={`${BACKEND_URL}${painting.image_thumbnail}`}
                            alt={painting.title || painting.code_no}
                            className="w-12 h-12 object-cover rounded"
                          />
                        </TableCell>
                        <TableCell className="font-mono text-sm">{painting.code_no}</TableCell>
                        <TableCell className="font-medium">
                          {painting.title || "-"}
                        </TableCell>
                        <TableCell className="text-[#9A9A90]">
                          {painting.medium_name}
                        </TableCell>
                        <TableCell className="text-[#9A9A90]">
                          {painting.category_name}
                        </TableCell>
                        <TableCell className="text-[#9A9A90]">
                          {painting.width}" × {painting.height}"
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => openDialog(painting)}
                              data-testid={`edit-painting-${painting.id}`}
                            >
                              <Pencil size={16} />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDelete(painting.id)}
                              className="text-red-600 hover:text-red-700"
                              data-testid={`delete-painting-${painting.id}`}
                            >
                              <Trash2 size={16} />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Add/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-serif">
              {editingPainting ? "Edit Painting" : "Add Painting"}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Image Upload */}
            <div>
              <Label>Image {!editingPainting && "*"}</Label>
              <div className="mt-2">
                {imagePreview ? (
                  <div className="relative inline-block">
                    <img
                      src={imagePreview}
                      alt="Preview"
                      className="w-32 h-32 object-cover rounded"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setImageFile(null);
                        setImagePreview(editingPainting ? `${BACKEND_URL}${editingPainting.image_thumbnail}` : null);
                      }}
                      className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center"
                    >
                      <X size={14} />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-32 h-32 border-2 border-dashed border-[#E0E0D8] rounded flex flex-col items-center justify-center text-[#9A9A90] hover:border-[#3A4D39] hover:text-[#3A4D39] transition-colors"
                  >
                    <Upload size={24} />
                    <span className="text-xs mt-2">Upload</span>
                  </button>
                )}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleImageChange}
                  className="hidden"
                  data-testid="painting-image-input"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="code_no">Code No *</Label>
                <Input
                  id="code_no"
                  value={formData.code_no}
                  onChange={(e) => setFormData({ ...formData, code_no: e.target.value })}
                  placeholder="e.g., ART-001"
                  required
                  className="mt-1"
                  data-testid="painting-code-input"
                />
              </div>
              <div>
                <Label htmlFor="title">Title</Label>
                <Input
                  id="title"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="Painting title"
                  className="mt-1"
                  data-testid="painting-title-input"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="medium_id">Medium *</Label>
              <Select
                value={formData.medium_id}
                onValueChange={(value) => setFormData({ ...formData, medium_id: value })}
              >
                <SelectTrigger className="mt-1" data-testid="painting-medium-select">
                  <SelectValue placeholder="Select medium" />
                </SelectTrigger>
                <SelectContent>
                  {mediums.map((medium) => (
                    <SelectItem key={medium.id} value={medium.id}>
                      {medium.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="category_id">Category *</Label>
              <Select
                value={formData.category_id}
                onValueChange={(value) => setFormData({ ...formData, category_id: value })}
              >
                <SelectTrigger className="mt-1" data-testid="painting-category-select">
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((category) => (
                    <SelectItem key={category.id} value={category.id}>
                      {category.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="width">Width (inches) *</Label>
                <Input
                  id="width"
                  type="number"
                  step="0.1"
                  min="0"
                  value={formData.width}
                  onChange={(e) => setFormData({ ...formData, width: e.target.value })}
                  placeholder="24"
                  required
                  className="mt-1"
                  data-testid="painting-width-input"
                />
              </div>
              <div>
                <Label htmlFor="height">Height (inches) *</Label>
                <Input
                  id="height"
                  type="number"
                  step="0.1"
                  min="0"
                  value={formData.height}
                  onChange={(e) => setFormData({ ...formData, height: e.target.value })}
                  placeholder="36"
                  required
                  className="mt-1"
                  data-testid="painting-height-input"
                />
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={saving}
                className="btn-primary"
                data-testid="save-painting-btn"
              >
                {saving ? "Saving..." : "Save"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
};

export default AdminPaintings;
