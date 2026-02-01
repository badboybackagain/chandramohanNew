import React, { useState, useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import axios from "axios";
import { API } from "../App";
import { ArrowLeft, ChevronDown, X } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";

const CategoryPage = () => {
  const { categoryId } = useParams();
  const [category, setCategory] = useState(null);
  const [paintings, setPaintings] = useState([]);
  const [mediums, setMediums] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Filters
  const [selectedMedium, setSelectedMedium] = useState("");
  const [selectedSize, setSelectedSize] = useState("");
  const [sortOrder, setSortOrder] = useState("desc");

  const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [catRes, medRes] = await Promise.all([
          axios.get(`${API}/categories/${categoryId}`),
          axios.get(`${API}/mediums`)
        ]);
        setCategory(catRes.data);
        setMediums(medRes.data);
      } catch (error) {
        console.error("Failed to fetch data:", error);
      }
    };
    fetchData();
  }, [categoryId]);

  useEffect(() => {
    const fetchPaintings = async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        params.append("category_id", categoryId);
        params.append("sort_order", sortOrder);
        
        if (selectedMedium) {
          params.append("medium_id", selectedMedium);
        }
        
        if (selectedSize) {
          const [minW, maxW, minH, maxH] = selectedSize.split("-").map(Number);
          if (minW) params.append("min_width", minW);
          if (maxW) params.append("max_width", maxW);
          if (minH) params.append("min_height", minH);
          if (maxH) params.append("max_height", maxH);
        }

        const response = await axios.get(`${API}/paintings?${params.toString()}`);
        setPaintings(response.data);
      } catch (error) {
        console.error("Failed to fetch paintings:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchPaintings();
  }, [categoryId, selectedMedium, selectedSize, sortOrder]);

  const clearFilters = () => {
    setSelectedMedium("");
    setSelectedSize("");
    setSortOrder("desc");
  };

  const hasActiveFilters = selectedMedium || selectedSize || sortOrder !== "desc";

  return (
    <div className="min-h-screen bg-[#FAFAF5]">
      {/* Header */}
      <section className="pt-28 pb-12 px-6 md:px-12 lg:px-24">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-sm text-[#9A9A90] hover:text-[#3A4D39] transition-colors mb-8"
          data-testid="back-to-home"
        >
          <ArrowLeft size={16} />
          Back to Gallery
        </Link>

        <h1 
          className="font-serif text-3xl sm:text-4xl lg:text-5xl font-semibold text-[#2C2C2C]"
          data-testid="category-title"
        >
          {category?.name || "Loading..."}
        </h1>
        {category?.description && (
          <p className="mt-4 text-base text-[#9A9A90] max-w-2xl">
            {category.description}
          </p>
        )}
      </section>

      {/* Filters */}
      <section className="px-6 md:px-12 lg:px-24 pb-8">
        <div className="flex flex-wrap items-center gap-4">
          {/* Medium Filter */}
          <Select value={selectedMedium} onValueChange={setSelectedMedium}>
            <SelectTrigger 
              className="w-[180px] bg-white border-[#E0E0D8]"
              data-testid="filter-medium"
            >
              <SelectValue placeholder="All Mediums" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">All Mediums</SelectItem>
              {mediums.map((medium) => (
                <SelectItem key={medium.id} value={medium.id}>
                  {medium.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Size Filter */}
          <Select value={selectedSize} onValueChange={setSelectedSize}>
            <SelectTrigger 
              className="w-[180px] bg-white border-[#E0E0D8]"
              data-testid="filter-size"
            >
              <SelectValue placeholder="All Sizes" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">All Sizes</SelectItem>
              <SelectItem value="0-12-0-12">Small (up to 12")</SelectItem>
              <SelectItem value="12-24-12-24">Medium (12" - 24")</SelectItem>
              <SelectItem value="24-48-24-48">Large (24" - 48")</SelectItem>
              <SelectItem value="48-999-48-999">Extra Large (48"+)</SelectItem>
            </SelectContent>
          </Select>

          {/* Sort Order */}
          <Select value={sortOrder} onValueChange={setSortOrder}>
            <SelectTrigger 
              className="w-[180px] bg-white border-[#E0E0D8]"
              data-testid="filter-sort"
            >
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="desc">Newest First</SelectItem>
              <SelectItem value="asc">Oldest First</SelectItem>
            </SelectContent>
          </Select>

          {/* Clear Filters */}
          {hasActiveFilters && (
            <button
              onClick={clearFilters}
              className="inline-flex items-center gap-1 text-sm text-[#C88D74] hover:text-[#3A4D39] transition-colors"
              data-testid="clear-filters"
            >
              <X size={14} />
              Clear filters
            </button>
          )}
        </div>
      </section>

      {/* Paintings Grid */}
      <section className="px-6 md:px-12 lg:px-24 pb-24">
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="animate-spin w-8 h-8 border-2 border-[#3A4D39] border-t-transparent rounded-full"></div>
          </div>
        ) : paintings.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-[#9A9A90] text-lg">No paintings found.</p>
            {hasActiveFilters && (
              <button
                onClick={clearFilters}
                className="mt-4 text-sm text-[#C88D74] hover:text-[#3A4D39] transition-colors"
              >
                Clear filters to see all paintings
              </button>
            )}
          </div>
        ) : (
          <div className="masonry-grid">
            {paintings.map((painting, index) => (
              <PaintingCard key={painting.id} painting={painting} index={index} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

const PaintingCard = ({ painting, index }) => {
  const [imageLoaded, setImageLoaded] = useState(false);
  const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

  // Varying aspect ratios for masonry
  const aspectRatios = ["aspect-[3/4]", "aspect-[4/5]", "aspect-[3/3]", "aspect-[5/4]"];
  const aspectRatio = aspectRatios[index % aspectRatios.length];

  return (
    <Link
      to={`/painting/${painting.id}`}
      className="masonry-item block group"
      data-cursor-hover
      data-cursor-text="VIEW ARTWORK"
      data-testid={`painting-card-${painting.id}`}
    >
      <div className="relative overflow-hidden bg-[#E8E8E0] rounded-sm card-hover">
        <div className={`${aspectRatio} relative`}>
          {!imageLoaded && (
            <div className="absolute inset-0 image-loading" />
          )}
          <img
            src={`${BACKEND_URL}${painting.image_grid}`}
            alt={painting.title || painting.code_no}
            className={`absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105 ${
              imageLoaded ? "opacity-100" : "opacity-0"
            }`}
            onLoad={() => setImageLoaded(true)}
          />
          
          {/* Overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
        </div>

        {/* Painting Info */}
        <div className="p-4">
          <h3 className="font-serif text-base font-medium text-[#2C2C2C] truncate">
            {painting.title || painting.code_no}
          </h3>
          <p className="text-xs text-[#9A9A90] mt-1">
            {painting.medium_name} • {painting.width}" × {painting.height}"
          </p>
        </div>
      </div>
    </Link>
  );
};

export default CategoryPage;
