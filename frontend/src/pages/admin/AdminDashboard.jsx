import React, { useState, useEffect } from "react";
import axios from "axios";
import { API, useAuth } from "../../App";
import AdminLayout from "../../components/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "../../components/ui/card";
import { FolderOpen, Palette, Image, MessageSquare } from "lucide-react";

const AdminDashboard = () => {
  const { token } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const response = await axios.get(`${API}/dashboard/stats`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setStats(response.data);
      } catch (error) {
        console.error("Failed to fetch stats:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, [token]);

  const statCards = [
    {
      title: "Categories",
      value: stats?.total_categories || 0,
      icon: FolderOpen,
      color: "text-blue-600",
      bg: "bg-blue-50"
    },
    {
      title: "Mediums",
      value: stats?.total_mediums || 0,
      icon: Palette,
      color: "text-purple-600",
      bg: "bg-purple-50"
    },
    {
      title: "Paintings",
      value: stats?.total_paintings || 0,
      icon: Image,
      color: "text-green-600",
      bg: "bg-green-50"
    },
    {
      title: "Enquiries",
      value: stats?.total_enquiries || 0,
      icon: MessageSquare,
      color: "text-orange-600",
      bg: "bg-orange-50"
    }
  ];

  return (
    <AdminLayout title="Dashboard">
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="animate-spin w-8 h-8 border-2 border-[#3A4D39] border-t-transparent rounded-full"></div>
        </div>
      ) : (
        <div className="space-y-8">
          {/* Stats Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {statCards.map((stat) => (
              <Card key={stat.title} className="border-[#E0E0D8]" data-testid={`stat-${stat.title.toLowerCase()}`}>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-[#9A9A90]">{stat.title}</p>
                      <p className="text-3xl font-semibold text-[#2C2C2C] mt-1">
                        {stat.value}
                      </p>
                    </div>
                    <div className={`w-12 h-12 rounded-full ${stat.bg} flex items-center justify-center`}>
                      <stat.icon className={stat.color} size={24} />
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Recent Enquiries */}
          <Card className="border-[#E0E0D8]">
            <CardHeader>
              <CardTitle className="text-lg font-semibold text-[#2C2C2C]">
                Recent Enquiries
              </CardTitle>
            </CardHeader>
            <CardContent>
              {stats?.recent_enquiries?.length > 0 ? (
                <div className="space-y-4">
                  {stats.recent_enquiries.map((enquiry) => (
                    <div
                      key={enquiry.id}
                      className="flex items-start justify-between p-4 bg-[#FAFAF5] rounded-sm"
                      data-testid={`recent-enquiry-${enquiry.id}`}
                    >
                      <div>
                        <p className="font-medium text-[#2C2C2C]">{enquiry.name}</p>
                        <p className="text-sm text-[#9A9A90]">{enquiry.email}</p>
                        <p className="text-sm text-[#9A9A90] mt-1">
                          About: {enquiry.painting_title || enquiry.painting_code}
                        </p>
                      </div>
                      <span className="text-xs text-[#9A9A90]">
                        {new Date(enquiry.created_at).toLocaleDateString()}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-[#9A9A90] text-center py-8">
                  No enquiries yet
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </AdminLayout>
  );
};

export default AdminDashboard;
