import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Users, Plus, Edit, Trash2, DollarSign } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

interface Examiner {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  specializations: string[];
  dailyRate: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

const examinerSchema = z.object({
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  email: z.string().email("Valid email is required"),
  phone: z.string().optional(),
  specializations: z.string().optional(),
  dailyRate: z.string().min(1, "Daily rate is required"),
});

type ExaminerFormData = z.infer<typeof examinerSchema>;

export default function ExaminerAdmin() {
  const [editingExaminer, setEditingExaminer] = useState<Examiner | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: examiners = [], isLoading } = useQuery<Examiner[]>({
    queryKey: ["/api/examiners"],
  });

  const form = useForm<ExaminerFormData>({
    resolver: zodResolver(examinerSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      email: "",
      phone: "",
      specializations: "",
      dailyRate: "300",
    },
  });

  const createMutation = useMutation({
    mutationFn: (data: ExaminerFormData) => {
      const examinerData = {
        ...data,
        specializations: data.specializations ? data.specializations.split(',').map(s => s.trim()) : [],
        dailyRate: parseInt(data.dailyRate) * 100, // Convert pounds to cents
      };
      return apiRequest("/api/examiners", "POST", examinerData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/examiners"] });
      setIsDialogOpen(false);
      form.reset();
      toast({
        title: "Success",
        description: "Examiner created successfully",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create examiner",
        variant: "destructive",
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: ExaminerFormData }) => {
      const examinerData = {
        ...data,
        specializations: data.specializations ? data.specializations.split(',').map(s => s.trim()) : [],
        dailyRate: parseInt(data.dailyRate) * 100, // Convert pounds to cents
      };
      return apiRequest(`/api/examiners/${id}`, "PATCH", examinerData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/examiners"] });
      setIsDialogOpen(false);
      setEditingExaminer(null);
      form.reset();
      toast({
        title: "Success",
        description: "Examiner updated successfully",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update examiner",
        variant: "destructive",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiRequest(`/api/examiners/${id}`, "DELETE"),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/examiners"] });
      toast({
        title: "Success",
        description: "Examiner deactivated successfully",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to deactivate examiner",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (data: ExaminerFormData) => {
    if (editingExaminer) {
      updateMutation.mutate({ id: editingExaminer.id, data });
    } else {
      createMutation.mutate(data);
    }
  };

  const handleEdit = (examiner: Examiner) => {
    setEditingExaminer(examiner);
    form.reset({
      firstName: examiner.firstName,
      lastName: examiner.lastName,
      email: examiner.email,
      phone: examiner.phone || "",
      specializations: examiner.specializations.join(', '),
      dailyRate: (examiner.dailyRate / 100).toString(), // Convert cents to pounds
    });
    setIsDialogOpen(true);
  };

  const handleAdd = () => {
    setEditingExaminer(null);
    form.reset({
      firstName: "",
      lastName: "",
      email: "",
      phone: "",
      specializations: "",
      dailyRate: "300",
    });
    setIsDialogOpen(true);
  };

  const formatCurrency = (cents: number) => {
    return `£${(cents / 100).toFixed(2)}`;
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Examiner Administration</h1>
          <p className="text-gray-600 mt-2">
            Manage examiner details, rates, and specializations
          </p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={handleAdd} data-testid="button-add-examiner">
              <Plus className="h-4 w-4 mr-2" />
              Add Examiner
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>
                {editingExaminer ? "Edit Examiner" : "Add New Examiner"}
              </DialogTitle>
              <DialogDescription>
                {editingExaminer 
                  ? "Update examiner details and rates"
                  : "Add a new examiner with their details and daily rate"
                }
              </DialogDescription>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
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
                        <Input {...field} data-testid="input-phone" />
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
                        <Input type="number" step="0.01" {...field} data-testid="input-daily-rate" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="specializations"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Specializations (Optional)</FormLabel>
                      <FormControl>
                        <Textarea 
                          {...field} 
                          placeholder="Ballet, Tap, Modern (comma separated)"
                          data-testid="input-specializations"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="flex justify-end space-x-2 pt-4">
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
                    data-testid="button-save-examiner"
                  >
                    {editingExaminer ? "Update" : "Create"}
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-6 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Examiners</CardTitle>
            <Users className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-total-examiners">
              {examiners.filter(e => e.isActive).length}
            </div>
            <p className="text-xs text-muted-foreground">
              Active examiners
            </p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Average Daily Rate</CardTitle>
            <DollarSign className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-average-rate">
              {examiners.length > 0 
                ? formatCurrency(examiners.reduce((acc, e) => acc + e.dailyRate, 0) / examiners.length)
                : "£0.00"
              }
            </div>
            <p className="text-xs text-muted-foreground">
              Per day
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Examiner Details</CardTitle>
          <CardDescription>
            Manage examiner contact information, rates, and specializations
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Contact</TableHead>
                <TableHead>Daily Rate</TableHead>
                <TableHead>Specializations</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {examiners.map((examiner) => (
                <TableRow key={examiner.id}>
                  <TableCell className="font-medium" data-testid={`text-name-${examiner.id}`}>
                    {examiner.firstName} {examiner.lastName}
                  </TableCell>
                  <TableCell data-testid={`text-contact-${examiner.id}`}>
                    <div className="space-y-1">
                      <div className="text-sm">{examiner.email}</div>
                      {examiner.phone && (
                        <div className="text-sm text-gray-600">{examiner.phone}</div>
                      )}
                    </div>
                  </TableCell>
                  <TableCell data-testid={`text-rate-${examiner.id}`}>
                    {formatCurrency(examiner.dailyRate)}
                  </TableCell>
                  <TableCell data-testid={`text-specializations-${examiner.id}`}>
                    {examiner.specializations.length > 0 ? (
                      <div className="flex flex-wrap gap-1">
                        {examiner.specializations.map((spec, index) => (
                          <Badge key={index} variant="secondary" className="text-xs">
                            {spec}
                          </Badge>
                        ))}
                      </div>
                    ) : (
                      <span className="text-gray-400">None specified</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge 
                      variant={examiner.isActive ? "default" : "secondary"}
                      data-testid={`badge-status-${examiner.id}`}
                    >
                      {examiner.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex space-x-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleEdit(examiner)}
                        data-testid={`button-edit-${examiner.id}`}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      {examiner.isActive && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => deleteMutation.mutate(examiner.id)}
                          disabled={deleteMutation.isPending}
                          data-testid={`button-deactivate-${examiner.id}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {examiners.length === 0 && (
            <div className="text-center py-8 text-gray-500">
              No examiners found. Add your first examiner to get started.
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}