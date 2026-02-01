import React, { useState, useEffect, useRef } from "react";
import { Link, useParams } from "react-router-dom";
import axios from "axios";
import { API } from "../App";
import { toast } from "sonner";
import { ArrowLeft, ChevronLeft, ChevronRight } from "lucide-react";
import { Input } from "../components/ui/input";
import { Textarea } from "../components/ui/textarea";
import { Button } from "../components/ui/button";
import { Label } from "../components/ui/label";

const PaintingDetailPage = () => {
  const { paintingId } = useParams();
  const [painting, setPainting] = useState(null);
  const [relatedPaintings, setRelatedPaintings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [imageLoaded, setImageLoaded] = useState(false);
  
  // Enquiry form
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    whatsapp_number: "",
    message: ""
  });
  const [submitting, setSubmitting] = useState(false);

  const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      setImageLoaded(false);
      try {
        const [paintingRes, relatedRes] = await Promise.all([
          axios.get(`${API}/paintings/${paintingId}`),
          axios.get(`${API}/paintings/related/${paintingId}`)
        ]);
        setPainting(paintingRes.data);
        setRelatedPaintings(relatedRes.data);
      } catch (error) {
        console.error("Failed to fetch painting:", error);
        toast.error("Failed to load painting");
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [paintingId]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      await axios.post(`${API}/enquiries`, {
        ...formData,
        painting_id: paintingId
      });
      toast.success("Enquiry submitted successfully!");
      setFormData({ name: "", email: "", whatsapp_number: "", message: "" });
    } catch (error) {
      toast.error("Failed to submit enquiry. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAFAF5]">
        <div className="animate-spin w-8 h-8 border-2 border-[#3A4D39] border-t-transparent rounded-full"></div>
      </div>
    );
  }

  if (!painting) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#FAFAF5]">
        <p className="text-[#9A9A90] text-lg mb-4">Painting not found</p>
        <Link to="/" className="btn-primary">
          Return to Gallery
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAFAF5]">
      {/* Back Navigation */}
      <div className="pt-28 px-6 md:px-12 lg:px-24">
        <Link
          to={`/category/${painting.category_id}`}
          className="inline-flex items-center gap-2 text-sm text-[#9A9A90] hover:text-[#3A4D39] transition-colors"
          data-testid="back-to-category"
        >
          <ArrowLeft size={16} />
          Back to {painting.category_name}
        </Link>
      </div>

      {/* Main Content */}
      <section className="py-12 px-6 md:px-12 lg:px-24">
        <div className="grid lg:grid-cols-5 gap-12 lg:gap-16">
          {/* Image - Takes 3 columns */}
          <div className="lg:col-span-3">
            <div className="relative bg-[#E8E8E0] rounded-sm overflow-hidden">
              {!imageLoaded && (
                <div className="absolute inset-0 image-loading aspect-[4/3]" />
              )}
              <img
                src={`${BACKEND_URL}${painting.image_detail}`}
                alt={painting.title || painting.code_no}
                className={`w-full h-auto transition-opacity duration-300 ${
                  imageLoaded ? "opacity-100" : "opacity-0"
                }`}
                onLoad={() => setImageLoaded(true)}
                data-testid="painting-image"
              />
            </div>
          </div>

          {/* Details & Form - Takes 2 columns */}
          <div className="lg:col-span-2 space-y-8">
            {/* Painting Details */}
            <div>
              <h1 
                className="font-serif text-2xl sm:text-3xl font-semibold text-[#2C2C2C] mb-6"
                data-testid="painting-title"
              >
                {painting.title || painting.code_no}
              </h1>

              <div className="space-y-4">
                <DetailRow label="Code" value={painting.code_no} />
                <DetailRow label="Medium" value={painting.medium_name} />
                <DetailRow label="Size" value={`${painting.width}" × ${painting.height}"`} />
                <DetailRow label="Category" value={painting.category_name} />
              </div>
            </div>

            {/* Enquiry Form */}
            <div className="border-t border-[#E0E0D8] pt-8">
              <h2 
                className="font-serif text-xl font-semibold text-[#2C2C2C] mb-6"
                data-testid="enquiry-form-title"
              >
                Enquire about this artwork
              </h2>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <Label htmlFor="name" className="text-sm font-medium text-[#2C2C2C]">
                    Name
                  </Label>
                  <Input
                    id="name"
                    name="name"
                    value={formData.name}
                    onChange={handleInputChange}
                    placeholder="Your name"
                    required
                    className="mt-1 form-input"
                    data-testid="enquiry-name"
                  />
                </div>

                <div>
                  <Label htmlFor="email" className="text-sm font-medium text-[#2C2C2C]">
                    Email
                  </Label>
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    value={formData.email}
                    onChange={handleInputChange}
                    placeholder="your@email.com"
                    required
                    className="mt-1 form-input"
                    data-testid="enquiry-email"
                  />
                </div>

                <div>
                  <Label htmlFor="whatsapp_number" className="text-sm font-medium text-[#2C2C2C]">
                    WhatsApp Number
                  </Label>
                  <Input
                    id="whatsapp_number"
                    name="whatsapp_number"
                    value={formData.whatsapp_number}
                    onChange={handleInputChange}
                    placeholder="+1 234 567 8900"
                    required
                    className="mt-1 form-input"
                    data-testid="enquiry-whatsapp"
                  />
                </div>

                <div>
                  <Label htmlFor="message" className="text-sm font-medium text-[#2C2C2C]">
                    Message
                  </Label>
                  <Textarea
                    id="message"
                    name="message"
                    value={formData.message}
                    onChange={handleInputChange}
                    placeholder="I'm interested in this artwork..."
                    required
                    rows={4}
                    className="mt-1 form-input resize-none"
                    data-testid="enquiry-message"
                  />
                </div>

                <Button
                  type="submit"
                  disabled={submitting}
                  className="w-full btn-primary disabled:opacity-50"
                  data-testid="enquiry-submit"
                >
                  {submitting ? "Sending..." : "Send Enquiry"}
                </Button>
              </form>
            </div>
          </div>
        </div>
      </section>

      {/* Related Paintings */}
      {relatedPaintings.length > 0 && (
        <section className="py-16 px-6 md:px-12 lg:px-24 border-t border-[#E0E0D8]">
          <h2 
            className="font-serif text-2xl font-semibold text-[#2C2C2C] mb-8"
            data-testid="related-title"
          >
            More from this collection
          </h2>
          <RelatedCarousel paintings={relatedPaintings} />
        </section>
      )}
    </div>
  );
};

const DetailRow = ({ label, value }) => (
  <div className="flex justify-between items-center py-2 border-b border-[#E0E0D8]">
    <span className="text-sm text-[#9A9A90]">{label}</span>
    <span className="text-sm font-medium text-[#2C2C2C]">{value}</span>
  </div>
);

const RelatedCarousel = ({ paintings }) => {
  const scrollRef = useRef(null);
  const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

  const scroll = (direction) => {
    if (scrollRef.current) {
      const scrollAmount = direction === "left" ? -320 : 320;
      scrollRef.current.scrollBy({ left: scrollAmount, behavior: "smooth" });
    }
  };

  return (
    <div className="relative">
      {/* Navigation Buttons */}
      <button
        onClick={() => scroll("left")}
        className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-4 z-10 w-10 h-10 bg-white rounded-full shadow-lg flex items-center justify-center text-[#2C2C2C] hover:bg-[#3A4D39] hover:text-white transition-colors hidden md:flex"
        data-testid="carousel-prev"
      >
        <ChevronLeft size={20} />
      </button>
      <button
        onClick={() => scroll("right")}
        className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-4 z-10 w-10 h-10 bg-white rounded-full shadow-lg flex items-center justify-center text-[#2C2C2C] hover:bg-[#3A4D39] hover:text-white transition-colors hidden md:flex"
        data-testid="carousel-next"
      >
        <ChevronRight size={20} />
      </button>

      {/* Carousel */}
      <div
        ref={scrollRef}
        className="flex gap-6 overflow-x-auto scrollbar-hide scroll-smooth pb-4"
        style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
      >
        {paintings.map((painting) => (
          <Link
            key={painting.id}
            to={`/painting/${painting.id}`}
            className="flex-shrink-0 w-64 group"
            data-cursor-hover
            data-cursor-text="VIEW"
            data-testid={`related-painting-${painting.id}`}
          >
            <div className="relative aspect-[3/4] bg-[#E8E8E0] rounded-sm overflow-hidden card-hover">
              <img
                src={`${BACKEND_URL}${painting.image_thumbnail}`}
                alt={painting.title || painting.code_no}
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
            </div>
            <h3 className="mt-3 font-medium text-sm text-[#2C2C2C] truncate">
              {painting.title || painting.code_no}
            </h3>
            <p className="text-xs text-[#9A9A90]">
              {painting.width}" × {painting.height}"
            </p>
          </Link>
        ))}
      </div>
    </div>
  );
};

export default PaintingDetailPage;
