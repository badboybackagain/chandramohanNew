import React, { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { Menu, X } from "lucide-react";

const Navigation = () => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [location]);

  return (
    <nav
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        isScrolled ? "glass-nav py-4" : "bg-transparent py-6"
      }`}
    >
      <div className="max-w-7xl mx-auto px-6 md:px-12 flex items-center justify-between">
        {/* Logo */}
        <Link 
          to="/" 
          className="font-serif text-xl md:text-2xl font-semibold tracking-tight text-[#2C2C2C]"
          data-testid="nav-logo"
        >
          Atelier
        </Link>

        {/* Desktop Navigation */}
        <div className="hidden md:flex items-center gap-8">
          <Link
            to="/"
            className={`text-sm font-medium tracking-wide transition-colors hover:text-[#3A4D39] ${
              location.pathname === "/" ? "text-[#3A4D39]" : "text-[#9A9A90]"
            }`}
            data-testid="nav-gallery"
          >
            Gallery
          </Link>
          <Link
            to="/admin"
            className="text-sm font-medium tracking-wide text-[#9A9A90] transition-colors hover:text-[#3A4D39]"
            data-testid="nav-admin"
          >
            Admin
          </Link>
        </div>

        {/* Mobile Menu Button */}
        <button
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          className="md:hidden p-2 text-[#2C2C2C]"
          data-testid="mobile-menu-toggle"
        >
          {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {/* Mobile Menu */}
      {isMobileMenuOpen && (
        <div className="md:hidden absolute top-full left-0 right-0 glass-nav border-t border-[#E0E0D8]">
          <div className="px-6 py-4 flex flex-col gap-4">
            <Link
              to="/"
              className="text-sm font-medium tracking-wide text-[#2C2C2C]"
              data-testid="mobile-nav-gallery"
            >
              Gallery
            </Link>
            <Link
              to="/admin"
              className="text-sm font-medium tracking-wide text-[#2C2C2C]"
              data-testid="mobile-nav-admin"
            >
              Admin
            </Link>
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navigation;
