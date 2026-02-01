import React, { useState, useEffect } from "react";
import axios from "axios";
import { API, useAuth } from "../../App";
import { toast } from "sonner";
import AdminLayout from "../../components/AdminLayout";
import { Card, CardContent } from "../../components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../../components/ui/table";
import { MessageSquare } from "lucide-react";

const AdminEnquiries = () => {
  const { token } = useAuth();
  const [enquiries, setEnquiries] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchEnquiries = async () => {
      try {
        const response = await axios.get(`${API}/enquiries`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setEnquiries(response.data);
      } catch (error) {
        toast.error("Failed to load enquiries");
      } finally {
        setLoading(false);
      }
    };
    fetchEnquiries();
  }, [token]);

  return (
    <AdminLayout title="Enquiries">
      <Card className="border-[#E0E0D8]">
        <CardContent className="p-0">
          {loading ? (
            <div className="flex items-center justify-center py-20">
              <div className="animate-spin w-8 h-8 border-2 border-[#3A4D39] border-t-transparent rounded-full"></div>
            </div>
          ) : enquiries.length === 0 ? (
            <div className="text-center py-20">
              <MessageSquare className="w-12 h-12 mx-auto text-[#9A9A90] mb-4" />
              <p className="text-[#9A9A90]">No enquiries yet</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>WhatsApp</TableHead>
                    <TableHead>Painting</TableHead>
                    <TableHead>Message</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {enquiries.map((enquiry) => (
                    <TableRow key={enquiry.id} data-testid={`enquiry-row-${enquiry.id}`}>
                      <TableCell className="text-[#9A9A90] whitespace-nowrap">
                        {new Date(enquiry.created_at).toLocaleDateString()}
                      </TableCell>
                      <TableCell className="font-medium">{enquiry.name}</TableCell>
                      <TableCell>
                        <a
                          href={`mailto:${enquiry.email}`}
                          className="text-[#3A4D39] hover:underline"
                        >
                          {enquiry.email}
                        </a>
                      </TableCell>
                      <TableCell>
                        <a
                          href={`https://wa.me/${enquiry.whatsapp_number.replace(/[^0-9]/g, "")}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[#3A4D39] hover:underline"
                        >
                          {enquiry.whatsapp_number}
                        </a>
                      </TableCell>
                      <TableCell className="text-[#9A9A90]">
                        {enquiry.painting_title || enquiry.painting_code}
                      </TableCell>
                      <TableCell className="max-w-xs">
                        <p className="truncate text-[#9A9A90]" title={enquiry.message}>
                          {enquiry.message}
                        </p>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </AdminLayout>
  );
};

export default AdminEnquiries;
