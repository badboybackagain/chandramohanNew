import React, { useState, useEffect } from "react";
import axios from "axios";
import { API, useAuth } from "../../App";
import { toast } from "sonner";
import AdminLayout from "../../components/AdminLayout";
import { Card, CardContent } from "../../components/ui/card";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { Textarea } from "../../components/ui/textarea";
import { Label } from "../../components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "../../components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../../components/ui/table";
import { Plus, Pencil, Trash2 } from "lucide-react";

const AdminMediums = () => {
  const { token } = useAuth();
  const [mediums, setMediums] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingMedium, setEditingMedium] = useState(null);
  const [formData, setFormData] = useState({ name: "", description: "" });
  const [saving, setSaving] = useState(false);

  const fetchMediums = async () => {
    try {
      const response = await axios.get(`${API}/mediums`);
      setMediums(response.data);
    } catch (error) {
      toast.error("Failed to load mediums");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMediums();
  }, []);

  const openDialog = (medium = null) => {
    if (medium) {
      setEditingMedium(medium);
      setFormData({ name: medium.name, description: medium.description || "" });
    } else {
      setEditingMedium(null);
      setFormData({ name: "", description: "" });
    }
    setDialogOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);

    try {
      if (editingMedium) {
        await axios.put(`${API}/mediums/${editingMedium.id}`, formData, {
          headers: { Authorization: `Bearer ${token}` }
        });
        toast.success("Medium updated");
      } else {
        await axios.post(`${API}/mediums`, formData, {
          headers: { Authorization: `Bearer ${token}` }
        });
        toast.success("Medium created");
      }
      setDialogOpen(false);
      fetchMediums();
    } catch (error) {
      toast.error(error.response?.data?.detail || "Failed to save medium");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this medium?")) return;

    try {
      await axios.delete(`${API}/mediums/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success("Medium deleted");
      fetchMediums();
    } catch (error) {
      toast.error(error.response?.data?.detail || "Failed to delete medium");
    }
  };

  return (
    <AdminLayout title="Mediums">
      <div className="space-y-6">
        {/* Header Actions */}
        <div className="flex justify-end">
          <Button
            onClick={() => openDialog()}
            className="btn-primary gap-2"
            data-testid="add-medium-btn"
          >
            <Plus size={18} />
            Add Medium
          </Button>
        </div>

        {/* Mediums Table */}
        <Card className="border-[#E0E0D8]">
          <CardContent className="p-0">
            {loading ? (
              <div className="flex items-center justify-center py-20">
                <div className="animate-spin w-8 h-8 border-2 border-[#3A4D39] border-t-transparent rounded-full"></div>
              </div>
            ) : mediums.length === 0 ? (
              <div className="text-center py-20">
                <p className="text-[#9A9A90]">No mediums yet</p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {mediums.map((medium) => (
                    <TableRow key={medium.id} data-testid={`medium-row-${medium.id}`}>
                      <TableCell className="font-medium">{medium.name}</TableCell>
                      <TableCell className="text-[#9A9A90] max-w-xs truncate">
                        {medium.description || "-"}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => openDialog(medium)}
                            data-testid={`edit-medium-${medium.id}`}
                          >
                            <Pencil size={16} />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDelete(medium.id)}
                            className="text-red-600 hover:text-red-700"
                            data-testid={`delete-medium-${medium.id}`}
                          >
                            <Trash2 size={16} />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Add/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-serif">
              {editingMedium ? "Edit Medium" : "Add Medium"}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="name">Name</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g., Oil on Canvas"
                required
                className="mt-1"
                data-testid="medium-name-input"
              />
            </div>
            <div>
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Optional description"
                rows={3}
                className="mt-1"
                data-testid="medium-description-input"
              />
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
                data-testid="save-medium-btn"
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

export default AdminMediums;
