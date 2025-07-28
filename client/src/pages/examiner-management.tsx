import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertExaminerSchema, type Examiner, type InsertExaminer } from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Pencil, Trash2, Plus, UserCheck } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";


const DANCE_GENRES = [
  "Ballet",
  "Tap",
  "Modern",
  "Jazz",
  "Contemporary",
  "Hip Hop",
  "Musical Theatre",
  "Commercial"
];

export default function ExaminerManagement() {
  const [selectedExaminer, setSelectedExaminer] = useState<Examiner | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const { toast } = useToast();

  const { data: examiners = [], isLoading } = useQuery({
    queryKey: ["/api/examiners"],
  });

  const createMutation = useMutation({
    mutationFn: async (data: InsertExaminer) => {
      return apiRequest("/api/examiners", "POST", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/examiners"] });
      setIsDialogOpen(false);
      toast({
        title: "Success",
        description: "Examiner created successfully",
      });
    },
    onError: (error) => {
      console.error("Create examiner error:", error);
      toast({
        title: "Error", 
        description: error instanceof Error ? error.message : "Failed to create examiner",
        variant: "destructive",
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<InsertExaminer> }) => {
      return apiRequest(`/api/examiners/${id}`, "PATCH", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/examiners"] });
      setIsDialogOpen(false);
      setSelectedExaminer(null);
      toast({
        title: "Success",
        description: "Examiner updated successfully",
      });
    },
    onError: (error) => {
      console.error("Update examiner error:", error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to update examiner",
        variant: "destructive",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      return apiRequest(`/api/examiners/${id}`, "DELETE");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/examiners"] });
      toast({
        title: "Success",
        description: "Examiner deleted successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to delete examiner",
        variant: "destructive",
      });
    },
  });

  const form = useForm<InsertExaminer>({
    resolver: zodResolver(insertExaminerSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      email: "",
      phone: "",
      specializations: [],
      dailyRate: 30000, // £300 in cents
      isActive: true,
    },
  });

  const openDialog = (examiner?: Examiner) => {
    if (examiner) {
      setSelectedExaminer(examiner);
      form.reset({
        firstName: examiner.firstName,
        lastName: examiner.lastName,
        email: examiner.email,
        phone: examiner.phone || "",
        specializations: examiner.specializations || [],
        dailyRate: examiner.dailyRate,
        isActive: examiner.isActive ?? true,
      });
    } else {
      setSelectedExaminer(null);
      form.reset({
        firstName: "",
        lastName: "",
        email: "",
        phone: "",
        specializations: [],
        dailyRate: 30000,
        isActive: true,
      });
    }
    setIsDialogOpen(true);
  };

  const onSubmit = (data: InsertExaminer) => {
    if (selectedExaminer) {
      updateMutation.mutate({ id: selectedExaminer.id, data });
    } else {
      createMutation.mutate(data);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-GB', {
      style: 'currency',
      currency: 'GBP',
    }).format(amount / 100);
  };

  if (isLoading) {
    return (
      <div className="container mx-auto py-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-lg">Loading examiners...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold">Examiner Management</h1>
          <p className="text-muted-foreground">Manage dance exam examiners and their assignments</p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={() => openDialog()} data-testid="button-add-examiner">
              <Plus className="mr-2 h-4 w-4" />
              Add Examiner
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>
                {selectedExaminer ? "Edit Examiner" : "Add New Examiner"}
              </DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="firstName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>First Name</FormLabel>
                        <FormControl>
                          <Input {...field} data-testid="input-first-name" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="lastName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Last Name</FormLabel>
                        <FormControl>
                          <Input {...field} data-testid="input-last-name" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email</FormLabel>
                      <FormControl>
                        <Input type="email" {...field} data-testid="input-email" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="phone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Phone (Optional)</FormLabel>
                      <FormControl>
                        <Input {...field} value={field.value || ""} data-testid="input-phone" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="dailyRate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Daily Rate (£)</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          step="0.01"
                          min="0"
                          {...field}
                          value={field.value ? (field.value / 100).toFixed(2) : ""}
                          onChange={(e) => {
                            const value = parseFloat(e.target.value) || 0;
                            field.onChange(Math.round(value * 100));
                          }}
                          data-testid="input-daily-rate"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="flex justify-end space-x-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setIsDialogOpen(false)}
                    data-testid="button-cancel"
                  >
                    Cancel
                  </Button>
                  <Button 
                    type="submit" 
                    disabled={createMutation.isPending || updateMutation.isPending}
                    data-testid="button-save"
                  >
                    {selectedExaminer ? "Update" : "Create"}
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-4">
        {!Array.isArray(examiners) || examiners.length === 0 ? (
          <div className="text-center py-12">
            <UserCheck className="mx-auto h-12 w-12 text-muted-foreground" />
            <h3 className="mt-4 text-lg font-semibold">No examiners found</h3>
            <p className="text-muted-foreground">Get started by adding your first examiner.</p>
          </div>
        ) : (
          (examiners as Examiner[]).map((examiner: Examiner) => (
            <div
              key={examiner.id}
              className="flex items-center justify-between p-4 border rounded-lg"
              data-testid={`card-examiner-${examiner.id}`}
            >
              <div className="flex-1">
                <div className="flex items-center gap-3">
                  <h3 className="font-semibold text-lg">
                    {examiner.firstName} {examiner.lastName}
                  </h3>
                  {!examiner.isActive && (
                    <Badge variant="secondary">Inactive</Badge>
                  )}
                </div>
                <p className="text-muted-foreground">{examiner.email}</p>
                {examiner.phone && (
                  <p className="text-sm text-muted-foreground">{examiner.phone}</p>
                )}
                <div className="flex items-center gap-2 mt-2">
                  <span className="text-sm font-medium">Daily Rate:</span>
                  <span className="text-sm">{formatCurrency(examiner.dailyRate)}</span>
                </div>
                {examiner.specializations && examiner.specializations.length > 0 && (
                  <div className="flex gap-1 mt-2">
                    {examiner.specializations.map((spec: string) => (
                      <Badge key={spec} variant="outline" className="text-xs">
                        {spec}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => openDialog(examiner)}
                  data-testid={`button-edit-${examiner.id}`}
                >
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => deleteMutation.mutate(examiner.id)}
                  disabled={deleteMutation.isPending}
                  data-testid={`button-delete-${examiner.id}`}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}