import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { DollarSign, Edit, Plus } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/authUtils";

interface Qualification {
  id: string;
  level: string;
  genre: string;
  baseDuration: number;
  maxStudents: number;
  examFee: number;
  isActive: boolean;
}

export default function FeeManagement() {
  const { toast } = useToast();
  const [editingQualification, setEditingQualification] = useState<Qualification | null>(null);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);

  const { data: qualifications = [], isLoading } = useQuery<Qualification[]>({
    queryKey: ["/api/qualifications"],
    retry: false,
  });

  const updateQualificationMutation = useMutation({
    mutationFn: async (data: { id: string; examFee: number; isActive: boolean }) => {
      const res = await apiRequest("PUT", `/api/qualifications/${data.id}`, {
        examFee: data.examFee,
        isActive: data.isActive,
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/qualifications"] });
      toast({
        title: "Success",
        description: "Qualification updated successfully",
      });
      setIsEditDialogOpen(false);
      setEditingQualification(null);
    },
    onError: (error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Error",
        description: "Failed to update qualification",
        variant: "destructive",
      });
    },
  });

  const createQualificationMutation = useMutation({
    mutationFn: async (data: {
      level: string;
      genre: string;
      baseDuration: number;
      maxStudents: number;
      examFee: number;
      saveAndAddAnother?: boolean;
    }) => {
      const res = await apiRequest("POST", "/api/qualifications", {
        level: data.level,
        genre: data.genre,
        baseDuration: data.baseDuration,
        maxStudents: data.maxStudents,
        examFee: data.examFee,
      });
      return { result: res.json(), saveAndAddAnother: data.saveAndAddAnother };
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/qualifications"] });
      toast({
        title: "Success",
        description: "Qualification created successfully",
      });
      if (!data.saveAndAddAnother) {
        setIsCreateDialogOpen(false);
      }
      // Reset form for "Save and Add Another"
      if (data.saveAndAddAnother) {
        const form = document.getElementById('create-qualification-form') as HTMLFormElement;
        if (form) {
          form.reset();
          // Reset to default values
          const baseDurationInput = form.querySelector('[name="baseDuration"]') as HTMLInputElement;
          const maxStudentsInput = form.querySelector('[name="maxStudents"]') as HTMLInputElement;
          if (baseDurationInput) baseDurationInput.value = "15";
          if (maxStudentsInput) maxStudentsInput.value = "4";
        }
      }
    },
    onError: (error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Error",
        description: "Failed to create qualification",
        variant: "destructive",
      });
    },
  });

  const formatCurrency = (cents: number) => {
    return new Intl.NumberFormat("en-GB", {
      style: "currency",
      currency: "GBP",
    }).format(cents / 100);
  };

  const handleEditQualification = (qualification: Qualification) => {
    setEditingQualification(qualification);
    setIsEditDialogOpen(true);
  };

  const handleUpdateFee = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editingQualification) return;

    const formData = new FormData(event.currentTarget);
    const examFee = Math.round(parseFloat(formData.get("examFee") as string) * 100);
    const isActive = formData.get("isActive") === "on";

    updateQualificationMutation.mutate({
      id: editingQualification.id,
      examFee,
      isActive,
    });
  };

  const handleCreateQualification = (event: React.FormEvent<HTMLFormElement>, saveAndAddAnother = false) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    
    createQualificationMutation.mutate({
      level: formData.get("level") as string,
      genre: formData.get("genre") as string,
      baseDuration: parseInt(formData.get("baseDuration") as string),
      maxStudents: parseInt(formData.get("maxStudents") as string),
      examFee: Math.round(parseFloat(formData.get("examFee") as string) * 100),
      saveAndAddAnother,
    });
  };

  return (
    <div className="p-6 space-y-6" data-testid="fee-management">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Fee Management</h1>
          <p className="text-gray-600 mt-1">Manage qualification levels and examination fees</p>
        </div>
        <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button data-testid="button-add-qualification">
              <Plus className="h-4 w-4 mr-2" />
              Add Qualification
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create New Qualification</DialogTitle>
            </DialogHeader>
            <form id="create-qualification-form" onSubmit={handleCreateQualification} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="level">Level</Label>
                  <Input
                    id="level"
                    name="level"
                    placeholder="e.g., Primary, Intermediate"
                    required
                    data-testid="input-level"
                  />
                </div>
                <div>
                  <Label htmlFor="genre">Genre</Label>
                  <Input
                    id="genre"
                    name="genre"
                    placeholder="e.g., Ballet, Tap, Modern"
                    required
                    data-testid="input-genre"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="baseDuration">Base Duration (minutes)</Label>
                  <Input
                    id="baseDuration"
                    name="baseDuration"
                    type="number"
                    defaultValue="15"
                    required
                    data-testid="input-base-duration"
                  />
                </div>
                <div>
                  <Label htmlFor="maxStudents">Max Students</Label>
                  <Input
                    id="maxStudents"
                    name="maxStudents"
                    type="number"
                    defaultValue="4"
                    required
                    data-testid="input-max-students"
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="examFee">Exam Fee (GBP)</Label>
                <Input
                  id="examFee"
                  name="examFee"
                  type="number"
                  step="0.01"
                  placeholder="35.00"
                  required
                  data-testid="input-exam-fee"
                />
              </div>
              <div className="flex justify-between">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsCreateDialogOpen(false)}
                  disabled={createQualificationMutation.isPending}
                >
                  Cancel
                </Button>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={(e) => {
                      const form = e.currentTarget.closest('form') as HTMLFormElement;
                      if (form) {
                        const formData = new FormData(form);
                        createQualificationMutation.mutate({
                          level: formData.get("level") as string,
                          genre: formData.get("genre") as string,
                          baseDuration: parseInt(formData.get("baseDuration") as string),
                          maxStudents: parseInt(formData.get("maxStudents") as string),
                          examFee: Math.round(parseFloat(formData.get("examFee") as string) * 100),
                          saveAndAddAnother: true,
                        });
                      }
                    }}
                    disabled={createQualificationMutation.isPending}
                    data-testid="button-save-and-add-another"
                  >
                    {createQualificationMutation.isPending ? "Saving..." : "Save & Add Another"}
                  </Button>
                  <Button
                    type="submit"
                    disabled={createQualificationMutation.isPending}
                    data-testid="button-create-qualification"
                  >
                    {createQualificationMutation.isPending ? "Creating..." : "Save"}
                  </Button>
                </div>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Qualification Fees</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8">Loading qualifications...</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Level</TableHead>
                  <TableHead>Genre</TableHead>
                  <TableHead>Duration (per student)</TableHead>
                  <TableHead>Max Students</TableHead>
                  <TableHead>Exam Fee</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {qualifications.map((qualification) => (
                  <TableRow key={qualification.id} data-testid={`qualification-row-${qualification.id}`}>
                    <TableCell className="font-medium">{qualification.level}</TableCell>
                    <TableCell>{qualification.genre}</TableCell>
                    <TableCell>{qualification.baseDuration} min</TableCell>
                    <TableCell>{qualification.maxStudents}</TableCell>
                    <TableCell className="font-mono">
                      {formatCurrency(qualification.examFee)}
                    </TableCell>
                    <TableCell>
                      <Badge variant={qualification.isActive ? "default" : "secondary"}>
                        {qualification.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleEditQualification(qualification)}
                        data-testid={`button-edit-${qualification.id}`}
                      >
                        <Edit className="h-3 w-3 mr-1" />
                        Edit
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Edit Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              Edit {editingQualification?.level} {editingQualification?.genre}
            </DialogTitle>
          </DialogHeader>
          {editingQualification && (
            <form onSubmit={handleUpdateFee} className="space-y-4">
              <div>
                <Label htmlFor="editExamFee">Exam Fee (GBP)</Label>
                <Input
                  id="editExamFee"
                  name="examFee"
                  type="number"
                  step="0.01"
                  defaultValue={(editingQualification.examFee / 100).toFixed(2)}
                  required
                  data-testid="input-edit-exam-fee"
                />
              </div>
              <div className="flex items-center space-x-2">
                <Switch
                  id="editIsActive"
                  name="isActive"
                  defaultChecked={editingQualification.isActive}
                  data-testid="switch-is-active"
                />
                <Label htmlFor="editIsActive">Active</Label>
              </div>
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsEditDialogOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={updateQualificationMutation.isPending}
                  data-testid="button-update-qualification"
                >
                  Update Qualification
                </Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}