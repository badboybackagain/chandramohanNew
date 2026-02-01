import React, { useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../App";
import {
  LayoutDashboard,
  FolderOpen,
  Palette,
  Image,
  MessageSquare,
  LogOut,
  Menu,
  X
} from "lucide-react";

const AdminLayout = ({ children, title }) => {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate("/admin/login");
  };

  const menuItems = [
    { path: "/admin", icon: LayoutDashboard, label: "Dashboard" },
    { path: "/admin/categories", icon: FolderOpen, label: "Categories" },
    { path: "/admin/mediums", icon: Palette, label: "Mediums" },
    { path: "/admin/paintings", icon: Image, label: "Paintings" },
    { path: "/admin/enquiries", icon: MessageSquare, label: "Enquiries" },
  ];

  return (
    <div className="min-h-screen bg-[#FAFAF5] flex">
      {/* Sidebar - Desktop */}
      <aside className="hidden lg:flex flex-col w-64 admin-sidebar">
        <div className="p-6 border-b border-white/10">
          <Link to="/" className="font-serif text-xl font-semibold text-white" data-testid="admin-logo">
            Atelier
          </Link>
          <p className="text-xs text-white/50 mt-1">Admin Panel</p>
        </div>
        
        <nav className="flex-1 py-4">
          {menuItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={`admin-sidebar-item ${
                location.pathname === item.path ? "active" : ""
              }`}
              data-testid={`admin-nav-${item.label.toLowerCase()}`}
            >
              <item.icon size={18} />
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="p-4 border-t border-white/10">
          <button
            onClick={handleLogout}
            className="admin-sidebar-item w-full justify-start"
            data-testid="admin-logout"
          >
            <LogOut size={18} />
            Logout
          </button>
        </div>
      </aside>

      {/* Mobile Header & Sidebar */}
      <div className="lg:hidden fixed top-0 left-0 right-0 z-50 bg-[#3A4D39] text-white">
        <div className="flex items-center justify-between p-4">
          <Link to="/" className="font-serif text-lg font-semibold" data-testid="admin-mobile-logo">
            Atelier
          </Link>
          <button
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="p-2"
            data-testid="admin-mobile-menu-toggle"
          >
            {isSidebarOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

      {/* Mobile Sidebar Overlay */}
      {isSidebarOpen && (
        <div
          className="lg:hidden fixed inset-0 z-40 bg-black/50"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Mobile Sidebar */}
      <aside
        className={`lg:hidden fixed top-14 left-0 bottom-0 w-64 admin-sidebar z-50 transform transition-transform ${
          isSidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <nav className="py-4">
          {menuItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={`admin-sidebar-item ${
                location.pathname === item.path ? "active" : ""
              }`}
              onClick={() => setIsSidebarOpen(false)}
            >
              <item.icon size={18} />
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="p-4 border-t border-white/10">
          <button
            onClick={handleLogout}
            className="admin-sidebar-item w-full justify-start"
          >
            <LogOut size={18} />
            Logout
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 lg:ml-0">
        <div className="p-6 lg:p-8 pt-20 lg:pt-8">
          <h1 className="font-serif text-2xl lg:text-3xl font-semibold text-[#2C2C2C] mb-8">
            {title}
          </h1>
          {children}
        </div>
      </main>
    </div>
  );
};

export default AdminLayout;
