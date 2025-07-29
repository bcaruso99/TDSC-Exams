import { useState, useMemo } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertTimetableSchema, type Timetable, type Venue, type School } from "@shared/schema";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Calendar, Plus, Edit, Trash2, Clock, CheckCircle, XCircle, Filter, Building2, Eye, CreditCard, DollarSign } from "lucide-react";
import { Link } from "wouter";
import { z } from "zod";
import { isUnauthorizedError } from "@/lib/authUtils";
import { useAuth } from "@/hooks/useAuth";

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

// Extended timetable type for system admins with school and venue info
type TimetableWithDetails = Timetable & {
  school?: School;
  venue?: Venue;
};

export default function Timetables() {
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [schoolFilter, setSchoolFilter] = useState<string>("all");
  const [dateFilter, setDateFilter] = useState<string>("all");
  const { toast } = useToast();
  const { user } = useAuth();
  
  const isSystemAdmin = user?.role === "system_admin";

  const { data: timetables = [], isLoading: timetablesLoading } = useQuery<TimetableWithDetails[]>({
    queryKey: ["/api/timetables"],
    retry: false,
  });

  const { data: schools = [] } = useQuery<School[]>({
    queryKey: ["/api/schools"],
    retry: false,
    enabled: isSystemAdmin, // Only fetch schools for system admins
  });

  const { data: venues = [], isLoading: venuesLoading } = useQuery<Venue[]>({
    queryKey: ["/api/venues"],
    retry: false,
  });

  // Utility function to format currency
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-GB", {
      style: "currency",
      currency: "GBP",
    }).format(amount / 100);
  };

  // Custom hook to fetch balance data for a timetable
  const useTimetableBalance = (timetableId: string) => {
    return useQuery<{
      totalFees: number;
      totalPaid: number;
      balance: number;
    }>({
      queryKey: [`/api/timetables/${timetableId}/balance`],
      retry: false,
      enabled: !!timetableId,
    });
  };

  // Component to display payment information for a timetable
  const TimetablePaymentInfo = ({ timetableId }: { timetableId: string }) => {
    const { data: balance, isLoading } = useTimetableBalance(timetableId);

    if (isLoading) {
      return (
        <div className="flex items-center space-x-4 text-sm text-gray-600">
          <div className="animate-pulse">
            <div className="h-4 bg-gray-200 rounded w-20"></div>
          </div>
        </div>
      );
    }

    if (!balance) return null;

    return (
      <div className="border-t pt-3 mt-3">
        <div className="flex items-center justify-between text-sm">
          <div className="flex items-center space-x-4">
            <div className="flex items-center">
              <DollarSign className="h-4 w-4 mr-1 text-gray-500" />
              <span className="text-gray-600">Total: </span>
              <span className="font-medium">{formatCurrency(balance.totalFees)}</span>
            </div>
            <div className="flex items-center">
              <span className="text-gray-600">Paid: </span>
              <span className="font-medium text-green-600">{formatCurrency(balance.totalPaid)}</span>
            </div>
            <div className="flex items-center">
              <span className="text-gray-600">Due: </span>
              <span className={`font-medium ${balance.balance > 0 ? 'text-red-600' : 'text-green-600'}`}>
                {formatCurrency(balance.balance)}
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  };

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
      case "draft": return <Edit className="h-4 w-4" />;
      case "submitted": return <Clock className="h-4 w-4 text-blue-600" />;
      case "approved": return <CheckCircle className="h-4 w-4 text-green-600" />;
      case "examiner_assigned": return <Calendar className="h-4 w-4 text-purple-600" />;
      case "assessed": return <CheckCircle className="h-4 w-4 text-orange-600" />;
      case "completed": return <CheckCircle className="h-4 w-4 text-emerald-600" />;
      default: return <Clock className="h-4 w-4" />;
    }
  };

  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case "draft": return "bg-gray-50 text-gray-700 border-gray-200";
      case "submitted": return "bg-blue-50 text-blue-700 border-blue-200";
      case "approved": return "bg-green-50 text-green-700 border-green-200";
      case "examiner_assigned": return "bg-purple-50 text-purple-700 border-purple-200";
      case "assessed": return "bg-orange-50 text-orange-700 border-orange-200";
      case "completed": return "bg-emerald-50 text-emerald-700 border-emerald-200";
      default: return "bg-gray-50 text-gray-700 border-gray-200";
    }
  };

  const getPaymentStatusBadge = (paymentStatus?: string) => {
    if (!paymentStatus) return null;
    
    const paymentBadgeClass = (status: string) => {
      switch (status) {
        case "due": return "bg-yellow-50 text-yellow-700 border-yellow-200";
        case "overdue": return "bg-red-50 text-red-700 border-red-200";
        case "paid": return "bg-green-50 text-green-700 border-green-200";
        default: return "bg-gray-50 text-gray-700 border-gray-200";
      }
    };

    return (
      <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${paymentBadgeClass(paymentStatus)}`}>
        Payment: {paymentStatus.charAt(0).toUpperCase() + paymentStatus.slice(1)}
      </span>
    );
  };

  // Filter timetables based on selected filters
  const filteredTimetables = useMemo(() => {
    let filtered = timetables;

    // Status filter
    if (statusFilter !== "all") {
      filtered = filtered.filter(t => t.status === statusFilter);
    }

    // School filter (only for system admins)
    if (isSystemAdmin && schoolFilter !== "all") {
      filtered = filtered.filter(t => t.school?.id === schoolFilter);
    }

    // Date filter
    if (dateFilter !== "all") {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      filtered = filtered.filter(t => {
        if (!t.startDate) return false;
        const timetableDate = new Date(t.startDate);
        timetableDate.setHours(0, 0, 0, 0);
        
        switch (dateFilter) {
          case "past":
            return timetableDate < today;
          case "future":
            return timetableDate > today;
          case "today":
            return timetableDate.getTime() === today.getTime();
          default:
            return true;
        }
      });
    }

    return filtered;
  }, [timetables, statusFilter, schoolFilter, dateFilter, isSystemAdmin]);

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2" data-testid="text-timetables-title">
            {isSystemAdmin ? "All School Timetables" : "Timetables"}
          </h1>
          <p className="text-gray-600">
            {isSystemAdmin 
              ? "View and manage examination timetables for all dance schools."
              : "Create and manage examination timetables for your dance qualifications."
            }
          </p>
        </div>
        {!isSystemAdmin && (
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
        )}
      </div>

      {/* Filters for System Admin */}
      {isSystemAdmin && (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center">
              <Filter className="h-5 w-5 mr-2" />
              Filters
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="text-sm font-medium text-gray-700 mb-2 block">Status</label>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger data-testid="filter-status">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Statuses</SelectItem>
                    <SelectItem value="draft">Draft</SelectItem>
                    <SelectItem value="submitted">Submitted</SelectItem>
                    <SelectItem value="approved">Approved</SelectItem>
                    <SelectItem value="examiner_assigned">Examiner Assigned</SelectItem>
                    <SelectItem value="assessed">Assessed</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700 mb-2 block">School</label>
                <Select value={schoolFilter} onValueChange={setSchoolFilter}>
                  <SelectTrigger data-testid="filter-school">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Schools</SelectItem>
                    {schools.map((school) => (
                      <SelectItem key={school.id} value={school.id}>
                        {school.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700 mb-2 block">Date</label>
                <Select value={dateFilter} onValueChange={setDateFilter}>
                  <SelectTrigger data-testid="filter-date">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Dates</SelectItem>
                    <SelectItem value="past">Past</SelectItem>
                    <SelectItem value="today">Today</SelectItem>
                    <SelectItem value="future">Future</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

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
      ) : filteredTimetables.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredTimetables.map((timetable) => (
            <Card key={timetable.id} className="hover:shadow-lg transition-shadow" data-testid={`card-timetable-${timetable.id}`}>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <CardTitle className="text-lg mb-2">{timetable.name}</CardTitle>
                    {isSystemAdmin && timetable.school && (
                      <div className="flex items-center mb-2">
                        <Building2 className="h-4 w-4 mr-1 text-gray-500" />
                        <span className="text-sm text-gray-600">{timetable.school.name}</span>
                      </div>
                    )}
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${getStatusBadgeClass(timetable.status || 'draft')}`}>
                        {getStatusIcon(timetable.status || 'draft')}
                        <span className="ml-1 capitalize">{(timetable.status || 'draft').replace('_', ' ')}</span>
                      </span>
                      {getPaymentStatusBadge(timetable.paymentStatus || undefined)}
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

                {/* Payment Information */}
                <TimetablePaymentInfo timetableId={timetable.id} />

                <div className="flex items-center space-x-2 mt-4">
                  <Link href={`/timetables/${timetable.id}/builder`} className="flex-1">
                    <Button variant="outline" size="sm" className="w-full" data-testid={`button-edit-${timetable.id}`}>
                      <Edit className="h-4 w-4 mr-2" />
                      Edit
                    </Button>
                  </Link>
                  <Link href={`/timetables/${timetable.id}/preview`}>
                    <Button variant="outline" size="sm" data-testid={`button-preview-${timetable.id}`}>
                      <Eye className="h-4 w-4" />
                    </Button>
                  </Link>
                  <Link href={`/timetables/${timetable.id}/payments`}>
                    <Button variant="outline" size="sm" data-testid={`button-payments-${timetable.id}`}>
                      <CreditCard className="h-4 w-4" />
                    </Button>
                  </Link>
                  {!isSystemAdmin && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => deleteTimetableMutation.mutate(timetable.id)}
                      disabled={deleteTimetableMutation.isPending}
                      data-testid={`button-delete-${timetable.id}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="text-center py-12">
            <Calendar className="h-16 w-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-900 mb-2">
              {timetables.length === 0 ? "No timetables yet" : "No timetables match your filters"}
            </h3>
            <p className="text-gray-600 mb-6">
              {timetables.length === 0 
                ? "Create your first examination timetable to get started with scheduling your dance qualifications."
                : "Try adjusting your filters to see more timetables."
              }
            </p>
            {!isSystemAdmin && timetables.length === 0 && (
              <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
                <DialogTrigger asChild>
                  <Button data-testid="button-create-first-timetable">
                    <Plus className="h-4 w-4 mr-2" />
                    Create Timetable
                  </Button>
                </DialogTrigger>
              </Dialog>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
