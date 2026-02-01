import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import { API } from "../App";

const HomePage = () => {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const response = await axios.get(`${API}/categories`);
        setCategories(response.data);
      } catch (error) {
        console.error("Failed to fetch categories:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchCategories();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAFAF5]">
        <div className="animate-spin w-8 h-8 border-2 border-[#3A4D39] border-t-transparent rounded-full"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAFAF5]">
      {/* Hero Section */}
      <section className="pt-32 pb-20 px-6 md:px-12 lg:px-24">
        <div className="max-w-4xl">
          <h1 
            className="font-serif text-4xl sm:text-5xl lg:text-6xl font-semibold text-[#2C2C2C] leading-tight animate-fade-in-up"
            data-testid="hero-title"
          >
            Discover Original<br />
            <span className="text-[#C88D74]">Artworks</span>
          </h1>
          <p 
            className="mt-6 text-base lg:text-lg text-[#9A9A90] max-w-xl leading-relaxed animate-fade-in-up delay-200"
            data-testid="hero-subtitle"
          >
            Explore our curated collection of paintings, each piece telling its own unique story through color, texture, and emotion.
          </p>
        </div>
      </section>

      {/* Categories Section */}
      <section className="px-6 md:px-12 lg:px-24 pb-24">
        <h2 
          className="font-serif text-2xl md:text-3xl font-semibold text-[#2C2C2C] mb-12"
          data-testid="categories-title"
        >
          Browse by Category
        </h2>

        {categories.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-[#9A9A90] text-lg">No categories available yet.</p>
            <p className="text-[#9A9A90] text-sm mt-2">Check back soon or contact the artist.</p>
          </div>
        ) : (
          <div className="masonry-grid">
            {categories.map((category, index) => (
              <CategoryCard key={category.id} category={category} index={index} />
            ))}
          </div>
        )}
      </section>

      {/* Footer */}
      <footer className="border-t border-[#E0E0D8] py-12 px-6 md:px-12 lg:px-24">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="font-serif text-lg text-[#2C2C2C]">Atelier</p>
          <p className="text-sm text-[#9A9A90]">
            © {new Date().getFullYear()} All rights reserved
          </p>
        </div>
      </footer>
    </div>
  );
};

const CategoryCard = ({ category, index }) => {
  const [imageLoaded, setImageLoaded] = useState(false);
  const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

  // Generate different aspect ratios for masonry effect
  const aspectRatios = ["aspect-[3/4]", "aspect-[4/5]", "aspect-[3/3]", "aspect-[4/3]"];
  const aspectRatio = aspectRatios[index % aspectRatios.length];

  return (
    <Link
      to={`/category/${category.id}`}
      className="masonry-item block group"
      data-cursor-hover
      data-cursor-text="VIEW COLLECTION"
      data-testid={`category-card-${category.id}`}
    >
      <div className="relative overflow-hidden bg-[#E8E8E0] rounded-sm card-hover">
        <div className={`${aspectRatio} relative`}>
          {category.thumbnail ? (
            <>
              {!imageLoaded && (
                <div className="absolute inset-0 image-loading" />
              )}
              <img
                src={`${BACKEND_URL}${category.thumbnail}`}
                alt={category.name}
                className={`absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105 ${
                  imageLoaded ? "opacity-100" : "opacity-0"
                }`}
                onLoad={() => setImageLoaded(true)}
              />
            </>
          ) : (
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="text-[#9A9A90] text-sm">No image</span>
            </div>
          )}
          
          {/* Overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
        </div>

        {/* Category Info */}
        <div className="absolute bottom-0 left-0 right-0 p-4 md:p-6 transform translate-y-2 group-hover:translate-y-0 transition-transform duration-300">
          <h3 className="font-serif text-lg md:text-xl font-semibold text-white drop-shadow-lg">
            {category.name}
          </h3>
          <p className="text-sm text-white/80 mt-1">
            {category.painting_count} {category.painting_count === 1 ? "painting" : "paintings"}
          </p>
        </div>
      </div>
    </Link>
  );
};

export default HomePage;
