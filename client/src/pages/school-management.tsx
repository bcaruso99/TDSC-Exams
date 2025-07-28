import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Building2, Edit, Users, Calendar, DollarSign } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { School } from "@shared/schema";

const updateSchoolSchema = z.object({
  name: z.string().min(1, "School name is required"),
  email: z.string().email("Valid email is required"),
  phone: z.string().optional(),
  address: z.string().optional(),
  paymentTermsDays: z.number().min(1, "Payment terms must be at least 1 day").max(365, "Payment terms cannot exceed 365 days"),
});

type UpdateSchoolForm = z.infer<typeof updateSchoolSchema>;

export default function SchoolManagement() {
  const { toast } = useToast();
  const [editingSchool, setEditingSchool] = useState<School | null>(null);

  const { data: schools, isLoading } = useQuery({
    queryKey: ["/api/schools"],
  });

  const updateSchoolMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: UpdateSchoolForm }) => {
      return await apiRequest(`/api/schools/${id}`, "PUT", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/schools"] });
      toast({
        title: "Success",
        description: "School information updated successfully",
      });
      setEditingSchool(null);
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update school information",
        variant: "destructive",
      });
    },
  });

  const form = useForm<UpdateSchoolForm>({
    resolver: zodResolver(updateSchoolSchema),
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      address: "",
      paymentTermsDays: 30,
    },
  });

  const onEdit = (school: School) => {
    setEditingSchool(school);
    form.reset({
      name: school.name,
      email: school.email || "",
      phone: school.phone || "",
      address: school.address || "",
      paymentTermsDays: school.paymentTermsDays || 30,
    });
  };

  const onSubmit = (data: UpdateSchoolForm) => {
    if (editingSchool) {
      updateSchoolMutation.mutate({ id: editingSchool.id, data });
    }
  };

  if (isLoading) {
    return (
      <div className="container mx-auto py-8">
        <div className="flex items-center justify-center h-64">
          <div className="text-lg">Loading schools...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">School Management</h1>
          <p className="text-gray-600">Manage school information and payment terms</p>
        </div>
      </div>

      <div className="grid gap-6">
        {Array.isArray(schools) && schools.map((school: School) => (
          <Card key={school.id} className="hover:shadow-md transition-shadow">
            <CardHeader>
              <div className="flex items-start justify-between">
                <div className="flex items-center space-x-3">
                  <Building2 className="h-8 w-8 text-blue-600" />
                  <div>
                    <CardTitle className="text-xl">{school.name}</CardTitle>
                    <div className="flex items-center mt-2 space-x-4 text-sm text-gray-600">
                      <div className="flex items-center">
                        <Users className="h-4 w-4 mr-1" />
                        <span>Owner ID: {school.ownerId}</span>
                      </div>
                      <div className="flex items-center">
                        <Calendar className="h-4 w-4 mr-1" />
                        <span>Payment Terms: {school.paymentTermsDays || 30} days before exam</span>
                      </div>
                    </div>
                  </div>
                </div>
                <Dialog>
                  <DialogTrigger asChild>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => onEdit(school)}
                      data-testid={`button-edit-school-${school.id}`}
                    >
                      <Edit className="h-4 w-4 mr-2" />
                      Edit
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                      <DialogTitle>Edit School Information</DialogTitle>
                      <DialogDescription>
                        Update school details and payment terms
                      </DialogDescription>
                    </DialogHeader>
                    <Form {...form}>
                      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                        <FormField
                          control={form.control}
                          name="name"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>School Name</FormLabel>
                              <FormControl>
                                <Input {...field} data-testid="input-school-name" />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={form.control}
                          name="email"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Contact Email</FormLabel>
                              <FormControl>
                                <Input type="email" {...field} data-testid="input-contact-email" />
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
                              <FormLabel>Contact Phone</FormLabel>
                              <FormControl>
                                <Input {...field} data-testid="input-contact-phone" />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={form.control}
                          name="address"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Address</FormLabel>
                              <FormControl>
                                <Input {...field} data-testid="input-address" />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={form.control}
                          name="paymentTermsDays"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Payment Terms (Days Before Exam)</FormLabel>
                              <FormControl>
                                <Input
                                  type="number"
                                  min="1"
                                  max="365"
                                  {...field}
                                  onChange={(e) => field.onChange(parseInt(e.target.value) || 30)}
                                  data-testid="input-payment-terms"
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <div className="flex justify-end space-x-2 pt-4">
                          <Button type="submit" disabled={updateSchoolMutation.isPending} data-testid="button-save-school">
                            {updateSchoolMutation.isPending ? "Saving..." : "Save Changes"}
                          </Button>
                        </div>
                      </form>
                    </Form>
                  </DialogContent>
                </Dialog>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm font-medium text-gray-500">Contact Information</Label>
                  <div className="mt-1 space-y-1">
                    {school.email && (
                      <div className="text-sm">Email: {school.email}</div>
                    )}
                    {school.phone && (
                      <div className="text-sm">Phone: {school.phone}</div>
                    )}
                    {school.address && (
                      <div className="text-sm">Address: {school.address}</div>
                    )}
                  </div>
                </div>
                <div>
                  <Label className="text-sm font-medium text-gray-500">Financial Settings</Label>
                  <div className="mt-1">
                    <div className="flex items-center">
                      <DollarSign className="h-4 w-4 mr-1 text-green-600" />
                      <span className="text-sm">Payment due {school.paymentTermsDays || 30} days before exam date</span>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
        
        {!schools || (Array.isArray(schools) && schools.length === 0) && (
          <Card>
            <CardContent className="text-center py-8">
              <Building2 className="h-12 w-12 mx-auto text-gray-400 mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No schools found</h3>
              <p className="text-gray-600">Schools will appear here once they are created by users.</p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}