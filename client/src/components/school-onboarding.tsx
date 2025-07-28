import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { insertSchoolSchema } from "@shared/schema";
import { Building2, MapPin, Phone, Mail } from "lucide-react";
import { z } from "zod";

const schoolFormSchema = insertSchoolSchema.omit({ ownerId: true });
type SchoolFormData = z.infer<typeof schoolFormSchema>;

export default function SchoolOnboarding() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<SchoolFormData>({
    resolver: zodResolver(schoolFormSchema),
    defaultValues: {
      name: "",
      address: "",
      phone: "",
      email: "",
    },
  });

  const createSchoolMutation = useMutation({
    mutationFn: async (data: SchoolFormData) => {
      const response = await apiRequest('POST', '/api/schools', data);
      return await response.json();
    },
    onSuccess: () => {
      toast({
        title: "School Created",
        description: "Your dance school has been successfully set up!",
      });
      // Refresh the user data to include the new school
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
    },
    onError: (error) => {
      console.error("Error creating school:", error);
      toast({
        title: "Error",
        description: "Failed to create school. Please try again.",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: SchoolFormData) => {
    createSchoolMutation.mutate(data);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <div className="max-w-2xl w-full">
        <div className="text-center mb-8">
          <Building2 className="h-16 w-16 text-primary mx-auto mb-4" />
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Welcome to DanceExam Pro</h1>
          <p className="text-lg text-gray-600 mb-6">Let's set up your dance school to get started</p>
        </div>

        <Card className="shadow-xl">
          <CardHeader>
            <CardTitle className="text-2xl text-center">Create Your School Profile</CardTitle>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="flex items-center">
                        <Building2 className="h-4 w-4 mr-2" />
                        School Name
                      </FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="Enter your dance school name" 
                          {...field} 
                          data-testid="input-school-name"
                        />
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
                      <FormLabel className="flex items-center">
                        <MapPin className="h-4 w-4 mr-2" />
                        Address
                      </FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder="Enter your school's address" 
                          {...field}
                          value={field.value || ""}
                          data-testid="input-school-address"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="phone"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="flex items-center">
                          <Phone className="h-4 w-4 mr-2" />
                          Phone Number
                        </FormLabel>
                        <FormControl>
                          <Input 
                            placeholder="Phone number" 
                            {...field}
                            value={field.value || ""}
                            data-testid="input-school-phone"
                          />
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
                        <FormLabel className="flex items-center">
                          <Mail className="h-4 w-4 mr-2" />
                          Email Address
                        </FormLabel>
                        <FormControl>
                          <Input 
                            type="email" 
                            placeholder="school@example.com" 
                            {...field}
                            value={field.value || ""}
                            data-testid="input-school-email"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>



                <Button 
                  type="submit" 
                  className="w-full" 
                  size="lg"
                  disabled={createSchoolMutation.isPending}
                  data-testid="button-create-school"
                >
                  {createSchoolMutation.isPending ? "Creating School..." : "Create School & Continue"}
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>

        <div className="text-center mt-6 text-sm text-gray-500">
          Once your school is set up, you'll be able to manage students, venues, and create exam timetables.
        </div>
      </div>
    </div>
  );
}