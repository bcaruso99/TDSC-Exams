import { useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Calendar, Users, MapPin, Clock, Plus, DollarSign } from "lucide-react";
import { Link } from "wouter";
import { isUnauthorizedError } from "@/lib/authUtils";
import SchoolOnboarding from "@/components/school-onboarding";
import type { Timetable, Student, Venue } from "@shared/schema";

export default function Dashboard() {
  const { toast } = useToast();
  const { user, isAuthenticated, isLoading, hasSchool } = useAuth();

  const { data: timetables = [], isLoading: timetablesLoading } = useQuery<Timetable[]>({
    queryKey: ["/api/timetables"],
    retry: false,
  });

  const { data: students = [], isLoading: studentsLoading } = useQuery<Student[]>({
    queryKey: ["/api/students"],
    retry: false,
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

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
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
  }, [isAuthenticated, isLoading, toast]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  // Show school onboarding if user doesn't have a school yet
  if (isAuthenticated && !hasSchool) {
    return <SchoolOnboarding />;
  }

  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case "draft": return "status-draft";
      case "pending_approval": return "status-pending";
      case "approved": return "status-approved";
      case "rejected": return "status-rejected";
      default: return "status-draft";
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "draft": return <Clock className="h-4 w-4" />;
      case "pending_approval": return <Clock className="h-4 w-4" />;
      case "approved": return <Calendar className="h-4 w-4" />;
      case "rejected": return <Clock className="h-4 w-4" />;
      default: return <Clock className="h-4 w-4" />;
    }
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2" data-testid="text-dashboard-title">
          {user?.school?.name ? `${user.school.name} - Dashboard` : "TDSC Exam Management"}
        </h1>
        <p className="text-gray-600">
          {user?.school?.name 
            ? `Welcome back! Here's an overview of ${user.school.name}'s examination system.`
            : "Welcome back! Here's an overview of your dance school's TDSC examination system."
          }
        </p>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Timetables</p>
                <p className="text-3xl font-bold text-gray-900" data-testid="text-timetables-count">
                  {timetablesLoading ? "..." : timetables?.length || 0}
                </p>
              </div>
              <Calendar className="h-8 w-8 text-primary" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Students</p>
                <p className="text-3xl font-bold text-gray-900" data-testid="text-students-count">
                  {studentsLoading ? "..." : students?.length || 0}
                </p>
              </div>
              <Users className="h-8 w-8 text-primary" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Venues</p>
                <p className="text-3xl font-bold text-gray-900" data-testid="text-venues-count">
                  {venuesLoading ? "..." : venues?.length || 0}
                </p>
              </div>
              <MapPin className="h-8 w-8 text-primary" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Pending Approval</p>
                <p className="text-3xl font-bold text-gray-900" data-testid="text-pending-count">
                  {timetablesLoading ? "..." : timetables.filter(t => t.status === "pending_approval").length}
                </p>
              </div>
              <Clock className="h-8 w-8 text-primary" />
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Recent Timetables */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Recent Timetables</CardTitle>
              <Link href="/timetables">
                <Button variant="outline" size="sm" data-testid="button-view-all-timetables">
                  View All
                </Button>
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            {timetablesLoading ? (
              <div className="space-y-3">
                {[...Array(3)].map((_, i) => (
                  <div key={i} className="animate-pulse">
                    <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                    <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                  </div>
                ))}
              </div>
            ) : timetables.length > 0 ? (
              <div className="space-y-4">
                {timetables.slice(0, 5).map((timetable) => (
                  <div key={timetable.id} className="p-4 rounded-lg border" data-testid={`card-timetable-${timetable.id}`}>
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center space-x-3">
                        <div>
                          <h4 className="font-medium text-gray-900">{timetable.name}</h4>
                          <p className="text-sm text-gray-600">
                            {timetable.startDate ? new Date(timetable.startDate).toLocaleDateString() : 'No date set'}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${getStatusBadgeClass(timetable.status || "draft")}`}>
                          {getStatusIcon(timetable.status || "draft")}
                          <span className="ml-1 capitalize">{(timetable.status || "draft").replace('_', ' ')}</span>
                        </span>
                        <Link href={`/timetables/${timetable.id}/builder`}>
                          <Button variant="ghost" size="sm" data-testid={`button-edit-timetable-${timetable.id}`}>
                            Edit
                          </Button>
                        </Link>
                      </div>
                    </div>
                    {/* Payment Information */}
                    <TimetablePaymentInfo timetableId={timetable.id} />
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <Calendar className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No timetables yet</h3>
                <p className="text-gray-600 mb-4">Create your first examination timetable to get started.</p>
                <Link href="/timetables">
                  <Button data-testid="button-create-first-timetable">
                    <Plus className="h-4 w-4 mr-2" />
                    Create Timetable
                  </Button>
                </Link>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Quick Actions */}
        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <Link href="/timetables" className="block">
                <Button variant="outline" className="w-full justify-start" data-testid="button-quick-new-timetable">
                  <Calendar className="h-4 w-4 mr-2" />
                  New Timetable
                </Button>
              </Link>
              <Link href="/students" className="block">
                <Button variant="outline" className="w-full justify-start" data-testid="button-quick-add-student">
                  <Users className="h-4 w-4 mr-2" />
                  Add Student
                </Button>
              </Link>
              <Link href="/venues" className="block">
                <Button variant="outline" className="w-full justify-start" data-testid="button-quick-manage-venues">
                  <MapPin className="h-4 w-4 mr-2" />
                  Manage Venues
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
