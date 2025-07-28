import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertTimetableSchema, type Timetable, type Venue } from "@shared/schema";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Calendar, Plus, Edit, Trash2, Clock, CheckCircle, XCircle } from "lucide-react";
import { Link } from "wouter";
import { z } from "zod";
import { isUnauthorizedError } from "@/lib/authUtils";

const createTimetableSchema = insertTimetableSchema.omit({ 
  schoolId: true, 
  createdById: true, 
  approvedById: true 
}).extend({
  name: z.string().min(1, "Name is required"),
  startDate: z.string().min(1, "Start date is required"),
  numberOfDays: z.coerce.number().int().min(1, "Must be at least 1 day").max(7, "Cannot exceed 7 days"),
  startTime: z.string().min(1, "Start time is required"),
  venueId: z.string().min(1, "Venue is required"),
});

type CreateTimetableForm = z.infer<typeof createTimetableSchema>;

export default function Timetables() {
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const { toast } = useToast();

  const { data: timetables = [], isLoading: timetablesLoading } = useQuery<Timetable[]>({
    queryKey: ["/api/timetables"],
    retry: false,
  });

  const { data: venues = [], isLoading: venuesLoading } = useQuery<Venue[]>({
    queryKey: ["/api/venues"],
    retry: false,
  });

  const form = useForm<CreateTimetableForm>({
    resolver: zodResolver(createTimetableSchema),
    defaultValues: {
      name: "",
      startDate: "",
      numberOfDays: 1,
      startTime: "09:00",
      venueId: "",
    },
  });

  const createTimetableMutation = useMutation({
    mutationFn: async (data: CreateTimetableForm) => {
      const res = await apiRequest("POST", "/api/timetables", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/timetables"] });
      setIsCreateDialogOpen(false);
      form.reset();
      toast({
        title: "Success",
        description: "Timetable created successfully",
      });
    },
    onError: (error) => {
      console.error("Timetable creation error:", error);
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
        description: error.message || "Failed to create timetable",
        variant: "destructive",
      });
    },
  });

  const deleteTimetableMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/timetables/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/timetables"] });
      toast({
        title: "Success",
        description: "Timetable deleted successfully",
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
        description: "Failed to delete timetable",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: CreateTimetableForm) => {
    createTimetableMutation.mutate(data);
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "draft": return <Clock className="h-4 w-4" />;
      case "pending_approval": return <Clock className="h-4 w-4 text-blue-600" />;
      case "approved": return <CheckCircle className="h-4 w-4 text-green-600" />;
      case "rejected": return <XCircle className="h-4 w-4 text-red-600" />;
      default: return <Clock className="h-4 w-4" />;
    }
  };

  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case "draft": return "bg-yellow-50 text-yellow-700 border-yellow-200";
      case "pending_approval": return "bg-blue-50 text-blue-700 border-blue-200";
      case "approved": return "bg-green-50 text-green-700 border-green-200";
      case "rejected": return "bg-red-50 text-red-700 border-red-200";
      default: return "bg-gray-50 text-gray-700 border-gray-200";
    }
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2" data-testid="text-timetables-title">
            Timetables
          </h1>
          <p className="text-gray-600">
            Create and manage examination timetables for your dance qualifications.
          </p>
        </div>
        <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button data-testid="button-create-timetable">
              <Plus className="h-4 w-4 mr-2" />
              Create Timetable
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Create New Timetable</DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" data-testid="form-create-timetable">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Timetable Name</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="Summer 2024 Examinations" 
                          {...field} 
                          data-testid="input-timetable-name"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="startDate"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Start Date</FormLabel>
                        <FormControl>
                          <Input 
                            type="date" 
                            {...field} 
                            data-testid="input-timetable-start-date"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="numberOfDays"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Number of Days</FormLabel>
                        <FormControl>
                          <Input 
                            type="number" 
                            min="1" 
                            max="7" 
                            {...field} 
                            data-testid="input-timetable-days"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="startTime"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Start Time</FormLabel>
                      <FormControl>
                        <Input 
                          type="time" 
                          {...field} 
                          data-testid="input-timetable-start-time"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="venueId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Venue</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-venue">
                            <SelectValue placeholder="Select a venue" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {venuesLoading ? (
                            <SelectItem value="loading" disabled>Loading venues...</SelectItem>
                          ) : venues.length > 0 ? (
                            venues.map((venue) => (
                              <SelectItem key={venue.id} value={venue.id} data-testid={`option-venue-${venue.id}`}>
                                {venue.name}
                              </SelectItem>
                            ))
                          ) : (
                            <SelectItem value="no-venues" disabled>No venues available</SelectItem>
                          )}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="flex justify-end space-x-2 pt-4">
                  <Button 
                    type="button" 
                    variant="outline" 
                    onClick={() => setIsCreateDialogOpen(false)}
                    data-testid="button-cancel-create"
                  >
                    Cancel
                  </Button>
                  <Button 
                    type="submit" 
                    disabled={createTimetableMutation.isPending}
                    data-testid="button-submit-create"
                  >
                    {createTimetableMutation.isPending ? "Creating..." : "Create"}
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      {timetablesLoading ? (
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
      ) : timetables.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {timetables.map((timetable) => (
            <Card key={timetable.id} className="hover:shadow-lg transition-shadow" data-testid={`card-timetable-${timetable.id}`}>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <CardTitle className="text-lg mb-2">{timetable.name}</CardTitle>
                    <div className="flex items-center space-x-2">
                      <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${getStatusBadgeClass(timetable.status || 'draft')}`}>
                        {getStatusIcon(timetable.status || 'draft')}
                        <span className="ml-1 capitalize">{(timetable.status || 'draft').replace('_', ' ')}</span>
                      </span>
                    </div>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-2 text-sm text-gray-600 mb-4">
                  <div className="flex items-center">
                    <Calendar className="h-4 w-4 mr-2" />
                    {timetable.startDate ? new Date(timetable.startDate).toLocaleDateString() : 'No date set'}
                  </div>
                  <div className="flex items-center">
                    <Clock className="h-4 w-4 mr-2" />
                    Total Duration: {Math.floor((timetable.totalDuration || 0) / 60)}h {(timetable.totalDuration || 0) % 60}m
                  </div>
                </div>

                <div className="flex items-center space-x-2">
                  <Link href={`/timetables/${timetable.id}/builder`} className="flex-1">
                    <Button variant="outline" size="sm" className="w-full" data-testid={`button-edit-${timetable.id}`}>
                      <Edit className="h-4 w-4 mr-2" />
                      Edit
                    </Button>
                  </Link>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => deleteTimetableMutation.mutate(timetable.id)}
                    disabled={deleteTimetableMutation.isPending}
                    data-testid={`button-delete-${timetable.id}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="text-center py-12">
            <Calendar className="h-16 w-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-900 mb-2">No timetables yet</h3>
            <p className="text-gray-600 mb-6">
              Create your first examination timetable to get started with scheduling your dance qualifications.
            </p>
            <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
              <DialogTrigger asChild>
                <Button data-testid="button-create-first-timetable">
                  <Plus className="h-4 w-4 mr-2" />
                  Create Your First Timetable
                </Button>
              </DialogTrigger>
            </Dialog>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
