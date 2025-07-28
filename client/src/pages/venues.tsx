import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertVenueSchema, type Venue } from "@shared/schema";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { MapPin, Plus, Edit, Trash2, Users } from "lucide-react";
import { z } from "zod";
import { isUnauthorizedError } from "@/lib/authUtils";

const createVenueSchema = insertVenueSchema.omit({ schoolId: true }).extend({
  name: z.string().min(1, "Name is required"),
  address: z.string().optional(),
  capacity: z.coerce.number().int().min(1, "Capacity must be at least 1").optional(),
});

type CreateVenueForm = z.infer<typeof createVenueSchema>;

export default function Venues() {
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [editingVenue, setEditingVenue] = useState<Venue | null>(null);
  const { toast } = useToast();

  const { data: venues = [], isLoading: venuesLoading } = useQuery<Venue[]>({
    queryKey: ["/api/venues"],
    retry: false,
  });

  const form = useForm<CreateVenueForm>({
    resolver: zodResolver(createVenueSchema),
    defaultValues: {
      name: "",
      address: "",
      capacity: 20,
    },
  });

  const createVenueMutation = useMutation({
    mutationFn: async (data: CreateVenueForm) => {
      console.log("Making API request with data:", data);
      const res = await apiRequest("POST", "/api/venues", data);
      console.log("API response:", res);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/venues"] });
      setIsCreateDialogOpen(false);
      form.reset();
      toast({
        title: "Success",
        description: "Venue created successfully",
      });
    },
    onError: (error) => {
      console.error("Venue creation error:", error);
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
        description: error.message || "Failed to create venue",
        variant: "destructive",
      });
    },
  });

  const updateVenueMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<CreateVenueForm> }) => {
      const res = await apiRequest("PUT", `/api/venues/${id}`, data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/venues"] });
      setEditingVenue(null);
      form.reset();
      toast({
        title: "Success",
        description: "Venue updated successfully",
      });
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
        description: "Failed to update venue",
        variant: "destructive",
      });
    },
  });

  const deleteVenueMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/venues/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/venues"] });
      toast({
        title: "Success",
        description: "Venue deleted successfully",
      });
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
        description: "Failed to delete venue",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: CreateVenueForm) => {
    console.log("=== VENUE FORM SUBMISSION ===");
    console.log("Submitting venue data:", data);
    console.log("Form errors:", form.formState.errors);
    console.log("Form valid:", form.formState.isValid);
    console.log("Editing venue:", editingVenue);
    
    if (editingVenue) {
      console.log("Updating venue...");
      updateVenueMutation.mutate({ id: editingVenue.id, data });
    } else {
      console.log("Creating new venue...");
      createVenueMutation.mutate(data);
    }
  };

  const handleEdit = (venue: any) => {
    setEditingVenue(venue);
    form.reset({
      name: venue.name,
      address: venue.address || "",
      capacity: venue.capacity || 20,
    });
    setIsCreateDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setIsCreateDialogOpen(false);
    setEditingVenue(null);
    form.reset();
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2" data-testid="text-venues-title">
            Venues
          </h1>
          <p className="text-gray-600">
            Manage examination venues and their capacity settings.
          </p>
        </div>
        <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button data-testid="button-add-venue">
              <Plus className="h-4 w-4 mr-2" />
              Add Venue
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>
                {editingVenue ? "Edit Venue" : "Add New Venue"}
              </DialogTitle>
              <DialogDescription>
                {editingVenue ? "Update the venue details below." : "Add a new examination venue to your school."}
              </DialogDescription>
            </DialogHeader>
            <Form {...form}>
              <form 
                onSubmit={(e) => {
                  console.log("=== FORM SUBMIT EVENT ===");
                  console.log("Form submit event:", e);
                  return form.handleSubmit(onSubmit)(e);
                }} 
                className="space-y-4" 
                data-testid="form-venue"
              >
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Venue Name</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="Main Studio" 
                          {...field} 
                          data-testid="input-venue-name"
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
                      <FormLabel>Address (Optional)</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder="123 Main Street, City, State 12345"
                          className="resize-none"
                          {...field} 
                          data-testid="input-venue-address"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="capacity"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Capacity (Optional)</FormLabel>
                      <FormControl>
                        <Input 
                          type="number"
                          min="1"
                          placeholder="20" 
                          {...field} 
                          data-testid="input-venue-capacity"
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
                    onClick={handleCloseDialog}
                    data-testid="button-cancel-venue"
                  >
                    Cancel
                  </Button>
                  <Button 
                    type="submit" 
                    disabled={createVenueMutation.isPending || updateVenueMutation.isPending}
                    data-testid="button-submit-venue"
                    onClick={(e) => {
                      console.log("=== SUBMIT BUTTON CLICKED ===");
                      console.log("Button click event:", e);
                      console.log("Form state:", {
                        isValid: form.formState.isValid,
                        isSubmitting: form.formState.isSubmitting,
                        errors: form.formState.errors,
                        values: form.getValues()
                      });
                    }}
                  >
                    {createVenueMutation.isPending || updateVenueMutation.isPending 
                      ? (editingVenue ? "Updating..." : "Adding...") 
                      : (editingVenue ? "Update Venue" : "Add Venue")
                    }
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      {venuesLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardHeader>
                <div className="h-6 bg-gray-200 rounded w-3/4"></div>
                <div className="h-4 bg-gray-200 rounded w-1/2"></div>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div className="h-4 bg-gray-200 rounded"></div>
                  <div className="h-4 bg-gray-200 rounded w-2/3"></div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : venues.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {venues.map((venue) => (
            <Card key={venue.id} className="hover:shadow-lg transition-shadow" data-testid={`card-venue-${venue.id}`}>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <CardTitle className="text-lg mb-2 flex items-center">
                      <MapPin className="h-5 w-5 mr-2 text-primary" />
                      {venue.name}
                    </CardTitle>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {venue.address && (
                    <div className="text-sm text-gray-600">
                      <p className="whitespace-pre-line">{venue.address}</p>
                    </div>
                  )}

                  {venue.capacity && (
                    <div className="flex items-center text-sm text-gray-600">
                      <Users className="h-4 w-4 mr-2" />
                      Capacity: {venue.capacity} people
                    </div>
                  )}

                  <div className="flex items-center space-x-2 pt-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1"
                      onClick={() => handleEdit(venue)}
                      data-testid={`button-edit-venue-${venue.id}`}
                    >
                      <Edit className="h-4 w-4 mr-2" />
                      Edit
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => deleteVenueMutation.mutate(venue.id)}
                      disabled={deleteVenueMutation.isPending}
                      data-testid={`button-delete-venue-${venue.id}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="text-center py-12">
            <MapPin className="h-16 w-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-900 mb-2">No venues yet</h3>
            <p className="text-gray-600 mb-6">
              Add your first venue to start managing examination locations.
            </p>
            <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
              <DialogTrigger asChild>
                <Button data-testid="button-add-first-venue">
                  <Plus className="h-4 w-4 mr-2" />
                  Add Your First Venue
                </Button>
              </DialogTrigger>
            </Dialog>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
