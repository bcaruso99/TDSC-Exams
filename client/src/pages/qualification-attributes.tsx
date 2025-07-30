import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Plus, Edit, Trash2, Save, X } from "lucide-react";
import { useState } from "react";
import { apiRequest } from "@/lib/queryClient";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface QualificationLevel {
  id: string;
  name: string;
  sortOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

interface QualificationGenre {
  id: string;
  name: string;
  sortOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

interface QualificationAssessmentType {
  id: string;
  name: string;
  label: string;
  sortOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

interface EditItem {
  id: string;
  name: string;
  label?: string;
  sortOrder: number;
}

function AttributeTable({ 
  title, 
  items, 
  onAdd, 
  onEdit, 
  onDelete, 
  isLoading,
  showLabel = false
}: {
  title: string;
  items: any[];
  onAdd: (data: any) => void;
  onEdit: (id: string, data: any) => void;
  onDelete: (id: string) => void;
  isLoading: boolean;
  showLabel?: boolean;
}) {
  const [editingItem, setEditingItem] = useState<EditItem | null>(null);
  const [newItem, setNewItem] = useState<{ name: string; label?: string; sortOrder: number }>({
    name: "",
    label: "",
    sortOrder: (Math.max(...items.map(i => i.sortOrder), 0) + 1)
  });
  const [showAddForm, setShowAddForm] = useState(false);

  const handleSaveEdit = () => {
    if (editingItem) {
      onEdit(editingItem.id, {
        name: editingItem.name,
        ...(showLabel && { label: editingItem.label }),
        sortOrder: editingItem.sortOrder
      });
      setEditingItem(null);
    }
  };

  const handleSaveNew = () => {
    if (newItem.name) {
      onAdd({
        name: newItem.name,
        ...(showLabel && { label: newItem.label }),
        sortOrder: newItem.sortOrder
      });
      setNewItem({ name: "", label: "", sortOrder: (Math.max(...items.map(i => i.sortOrder), 0) + 2) });
      setShowAddForm(false);
    }
  };

  return (
    <Card data-testid={`card-${title.toLowerCase().replace(/\s+/g, '-')}`}>
      <CardHeader>
        <div className="flex justify-between items-center">
          <div>
            <CardTitle data-testid={`title-${title.toLowerCase().replace(/\s+/g, '-')}`}>{title}</CardTitle>
            <CardDescription>Manage {title.toLowerCase()} used in qualifications</CardDescription>
          </div>
          <Button 
            onClick={() => setShowAddForm(true)} 
            size="sm" 
            disabled={isLoading}
            data-testid={`button-add-${title.toLowerCase().replace(/\s+/g, '-')}`}
          >
            <Plus className="h-4 w-4 mr-2" />
            Add {title.slice(0, -1)}
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          {showAddForm && (
            <div className="border rounded-lg p-3 bg-muted/30">
              <div className="space-y-3">
                <div>
                  <Label htmlFor="new-name">Name</Label>
                  <Input
                    id="new-name"
                    value={newItem.name}
                    onChange={(e) => setNewItem(prev => ({ ...prev, name: e.target.value }))}
                    placeholder="Enter name"
                    data-testid={`input-new-${title.toLowerCase().replace(/\s+/g, '-')}-name`}
                  />
                </div>
                {showLabel && (
                  <div>
                    <Label htmlFor="new-label">Display Label</Label>
                    <Input
                      id="new-label"
                      value={newItem.label}
                      onChange={(e) => setNewItem(prev => ({ ...prev, label: e.target.value }))}
                      placeholder="Enter display label"
                      data-testid={`input-new-${title.toLowerCase().replace(/\s+/g, '-')}-label`}
                    />
                  </div>
                )}
                <div>
                  <Label htmlFor="new-order">Sort Order</Label>
                  <Input
                    id="new-order"
                    type="number"
                    value={newItem.sortOrder}
                    onChange={(e) => setNewItem(prev => ({ ...prev, sortOrder: parseInt(e.target.value) || 0 }))}
                    data-testid={`input-new-${title.toLowerCase().replace(/\s+/g, '-')}-order`}
                  />
                </div>
                <div className="flex gap-2">
                  <Button onClick={handleSaveNew} size="sm" data-testid={`button-save-new-${title.toLowerCase().replace(/\s+/g, '-')}`}>
                    <Save className="h-4 w-4 mr-2" />
                    Save
                  </Button>
                  <Button onClick={() => setShowAddForm(false)} variant="outline" size="sm" data-testid={`button-cancel-new-${title.toLowerCase().replace(/\s+/g, '-')}`}>
                    <X className="h-4 w-4 mr-2" />
                    Cancel
                  </Button>
                </div>
              </div>
            </div>
          )}

          {items.map((item) => (
            <div key={item.id} className="flex items-center justify-between p-3 border rounded-lg" data-testid={`row-${title.toLowerCase().replace(/\s+/g, '-')}-${item.id}`}>
              {editingItem?.id === item.id ? (
                <div className="flex-1 space-y-2">
                  <Input
                    value={editingItem?.name || ""}
                    onChange={(e) => setEditingItem(prev => prev ? { ...prev, name: e.target.value } : null)}
                    placeholder="Name"
                    data-testid={`input-edit-${item.id}-name`}
                  />
                  {showLabel && (
                    <Input
                      value={editingItem?.label || ""}
                      onChange={(e) => setEditingItem(prev => prev ? { ...prev, label: e.target.value } : null)}
                      placeholder="Display Label"
                      data-testid={`input-edit-${item.id}-label`}
                    />
                  )}
                  <Input
                    type="number"
                    value={editingItem?.sortOrder || 0}
                    onChange={(e) => setEditingItem(prev => prev ? { ...prev, sortOrder: parseInt(e.target.value) || 0 } : null)}
                    placeholder="Sort Order"
                    data-testid={`input-edit-${item.id}-order`}
                  />
                  <div className="flex gap-2">
                    <Button onClick={handleSaveEdit} size="sm" data-testid={`button-save-edit-${item.id}`}>
                      <Save className="h-4 w-4 mr-2" />
                      Save
                    </Button>
                    <Button onClick={() => setEditingItem(null)} variant="outline" size="sm" data-testid={`button-cancel-edit-${item.id}`}>
                      <X className="h-4 w-4 mr-2" />
                      Cancel
                    </Button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-medium" data-testid={`text-${item.id}-name`}>{item.name}</span>
                      {showLabel && item.label && (
                        <Badge variant="secondary" data-testid={`badge-${item.id}-label`}>{item.label}</Badge>
                      )}
                      <Badge variant="outline" data-testid={`badge-${item.id}-order`}>Order: {item.sortOrder}</Badge>
                      {!item.isActive && (
                        <Badge variant="destructive" data-testid={`badge-${item.id}-inactive`}>Inactive</Badge>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button 
                      onClick={() => setEditingItem({
                        id: item.id,
                        name: item.name,
                        label: item.label || "",
                        sortOrder: item.sortOrder
                      })} 
                      variant="outline" 
                      size="sm"
                      data-testid={`button-edit-${item.id}`}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button 
                      onClick={() => onDelete(item.id)} 
                      variant="destructive" 
                      size="sm"
                      data-testid={`button-delete-${item.id}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </>
              )}
            </div>
          ))}

          {items.length === 0 && !showAddForm && (
            <div className="text-center py-8 text-muted-foreground" data-testid={`empty-${title.toLowerCase().replace(/\s+/g, '-')}`}>
              No {title.toLowerCase()} found. Click "Add {title.slice(0, -1)}" to create one.
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

export default function QualificationAttributes() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch data
  const { data: levels = [], isLoading: levelsLoading } = useQuery<QualificationLevel[]>({
    queryKey: ["/api/admin/qualification-levels"],
  });

  const { data: genres = [], isLoading: genresLoading } = useQuery<QualificationGenre[]>({
    queryKey: ["/api/admin/qualification-genres"],
  });

  const { data: assessmentTypes = [], isLoading: assessmentTypesLoading } = useQuery<QualificationAssessmentType[]>({
    queryKey: ["/api/admin/qualification-assessment-types"],
  });

  // Mutations for levels
  const createLevelMutation = useMutation({
    mutationFn: (data: any) => apiRequest("/api/admin/qualification-levels", "POST", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/qualification-levels"] });
      toast({ title: "Level created successfully" });
    },
    onError: (error: any) => {
      console.error("Create level error:", error);
      const message = error?.response?.data?.message || error?.message || "Failed to create level";
      toast({ title: message, variant: "destructive" });
    },
  });

  const updateLevelMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => 
      apiRequest("PUT", `/api/admin/qualification-levels/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/qualification-levels"] });
      toast({ title: "Level updated successfully" });
    },
    onError: () => {
      toast({ title: "Failed to update level", variant: "destructive" });
    },
  });

  const deleteLevelMutation = useMutation({
    mutationFn: (id: string) => apiRequest("DELETE", `/api/admin/qualification-levels/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/qualification-levels"] });
      toast({ title: "Level deleted successfully" });
    },
    onError: () => {
      toast({ title: "Failed to delete level", variant: "destructive" });
    },
  });

  // Mutations for genres
  const createGenreMutation = useMutation({
    mutationFn: (data: any) => apiRequest("POST", "/api/admin/qualification-genres", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/qualification-genres"] });
      toast({ title: "Genre created successfully" });
    },
    onError: (error: any) => {
      console.error("Create genre error:", error);
      const message = error?.response?.data?.message || error?.message || "Failed to create genre";
      toast({ title: message, variant: "destructive" });
    },
  });

  const updateGenreMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => 
      apiRequest("PUT", `/api/admin/qualification-genres/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/qualification-genres"] });
      toast({ title: "Genre updated successfully" });
    },
    onError: () => {
      toast({ title: "Failed to update genre", variant: "destructive" });
    },
  });

  const deleteGenreMutation = useMutation({
    mutationFn: (id: string) => apiRequest("DELETE", `/api/admin/qualification-genres/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/qualification-genres"] });
      toast({ title: "Genre deleted successfully" });
    },
    onError: () => {
      toast({ title: "Failed to delete genre", variant: "destructive" });
    },
  });

  // Mutations for assessment types
  const createAssessmentTypeMutation = useMutation({
    mutationFn: (data: any) => apiRequest("POST", "/api/admin/qualification-assessment-types", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/qualification-assessment-types"] });
      toast({ title: "Assessment type created successfully" });
    },
    onError: (error: any) => {
      console.error("Create assessment type error:", error);
      const message = error?.response?.data?.message || error?.message || "Failed to create assessment type";
      toast({ title: message, variant: "destructive" });
    },
  });

  const updateAssessmentTypeMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => 
      apiRequest("PUT", `/api/admin/qualification-assessment-types/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/qualification-assessment-types"] });
      toast({ title: "Assessment type updated successfully" });
    },
    onError: () => {
      toast({ title: "Failed to update assessment type", variant: "destructive" });
    },
  });

  const deleteAssessmentTypeMutation = useMutation({
    mutationFn: (id: string) => apiRequest("DELETE", `/api/admin/qualification-assessment-types/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/qualification-assessment-types"] });
      toast({ title: "Assessment type deleted successfully" });
    },
    onError: () => {
      toast({ title: "Failed to delete assessment type", variant: "destructive" });
    },
  });

  return (
    <div className="space-y-6" data-testid="page-qualification-attributes">
      <div>
        <h1 className="text-3xl font-bold tracking-tight" data-testid="title-qualification-attributes">
          Qualification Attributes
        </h1>
        <p className="text-muted-foreground" data-testid="subtitle-qualification-attributes">
          Manage levels, genres, and assessment types used in qualifications
        </p>
      </div>

      <Alert data-testid="alert-admin-notice">
        <AlertDescription>
          This page is for system administrators only. Changes here will affect all schools and qualifications in the system.
        </AlertDescription>
      </Alert>

      <div className="grid gap-6">
        <AttributeTable
          title="Levels"
          items={levels}
          onAdd={(data) => createLevelMutation.mutate(data)}
          onEdit={(id, data) => updateLevelMutation.mutate({ id, data })}
          onDelete={(id) => deleteLevelMutation.mutate(id)}
          isLoading={levelsLoading}
        />

        <AttributeTable
          title="Genres"
          items={genres}
          onAdd={(data) => createGenreMutation.mutate(data)}
          onEdit={(id, data) => updateGenreMutation.mutate({ id, data })}
          onDelete={(id) => deleteGenreMutation.mutate(id)}
          isLoading={genresLoading}
        />

        <AttributeTable
          title="Assessment Types"
          items={assessmentTypes}
          onAdd={(data) => createAssessmentTypeMutation.mutate(data)}
          onEdit={(id, data) => updateAssessmentTypeMutation.mutate({ id, data })}
          onDelete={(id) => deleteAssessmentTypeMutation.mutate(id)}
          isLoading={assessmentTypesLoading}
          showLabel={true}
        />
      </div>
    </div>
  );
}