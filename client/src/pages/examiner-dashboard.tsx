import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Calendar, Clock, MapPin, Building2, Users, Eye, CheckCircle, XCircle } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { Link } from "wouter";

type ExaminerTimetable = {
  id: string;
  name: string;
  startDate: string;
  startTime: string;
  numberOfDays: number;
  status: string;
  paymentStatus: string;
  totalFees: number;
  examinerCost: number;
  school: {
    id: string;
    name: string;
  };
  venue: {
    id: string;
    name: string;
    address: string;
  };
  examiner: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  };
};

export default function ExaminerDashboard() {
  const { user } = useAuth();

  const { data: timetables = [], isLoading } = useQuery<ExaminerTimetable[]>({
    queryKey: ["/api/examiner/timetables"],
    retry: false,
  });

  const getStatusBadge = (status: string) => {
    const config = {
      draft: { color: "bg-gray-50 text-gray-700 border-gray-200", icon: null },
      submitted: { color: "bg-blue-50 text-blue-700 border-blue-200", icon: null },
      approved: { color: "bg-green-50 text-green-700 border-green-200", icon: <CheckCircle className="h-3 w-3" /> },
      rejected: { color: "bg-red-50 text-red-700 border-red-200", icon: <XCircle className="h-3 w-3" /> },
      examiner_assigned: { color: "bg-purple-50 text-purple-700 border-purple-200", icon: null },
      assessed: { color: "bg-indigo-50 text-indigo-700 border-indigo-200", icon: null },
      completed: { color: "bg-emerald-50 text-emerald-700 border-emerald-200", icon: <CheckCircle className="h-3 w-3" /> },
    }[status] || { color: "bg-gray-50 text-gray-700 border-gray-200", icon: null };

    return (
      <Badge className={`inline-flex items-center gap-1 ${config.color}`}>
        {config.icon}
        {status.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
      </Badge>
    );
  };

  const getPaymentStatusBadge = (status: string) => {
    const config = {
      due: { color: "bg-yellow-50 text-yellow-700 border-yellow-200" },
      overdue: { color: "bg-red-50 text-red-700 border-red-200" },
      paid: { color: "bg-green-50 text-green-700 border-green-200" },
    }[status] || { color: "bg-gray-50 text-gray-700 border-gray-200" };

    return (
      <Badge className={config.color}>
        {status?.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase()) || 'Not Set'}
      </Badge>
    );
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-GB', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  };

  const formatCurrency = (amountInCents: number) => {
    return `£${(amountInCents / 100).toFixed(2)}`;
  };

  // Categorize timetables by status
  const upcomingTimetables = timetables.filter(t => 
    ['examiner_assigned'].includes(t.status) && new Date(t.startDate) >= new Date()
  );
  
  const toAssessTimetables = timetables.filter(t => 
    t.status === 'examiner_assigned' && new Date(t.startDate) < new Date()
  );
  
  const completedTimetables = timetables.filter(t => 
    ['assessed', 'completed'].includes(t.status)
  );

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-7xl">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2" data-testid="text-examiner-dashboard-title">
          Examiner Dashboard
        </h1>
        <p className="text-gray-600">
          Welcome back, {user?.firstName} {user?.lastName}. Here are your assigned examination timetables.
        </p>
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Upcoming Exams</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-upcoming-count">
              {upcomingTimetables.length}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">To Assess</CardTitle>
            <CheckCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-to-assess-count">
              {toAssessTimetables.length}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Completed</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-completed-count">
              {completedTimetables.length}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Earnings</CardTitle>
            <Building2 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-total-earnings">
              {formatCurrency(timetables.reduce((sum, t) => sum + (t.examinerCost || 0), 0))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Timetables Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Calendar className="h-5 w-5 mr-2" />
            My Examination Timetables
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Timetable</TableHead>
                <TableHead>School</TableHead>
                <TableHead>Date & Time</TableHead>
                <TableHead>Venue</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Payment</TableHead>
                <TableHead>Earnings</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {timetables.map((timetable) => (
                <TableRow key={timetable.id} data-testid={`timetable-row-${timetable.id}`}>
                  <TableCell className="font-medium">
                    <div>
                      <div className="font-medium">{timetable.name}</div>
                      <div className="text-sm text-gray-500">
                        {timetable.numberOfDays} day{timetable.numberOfDays !== 1 ? 's' : ''}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center">
                      <Building2 className="h-4 w-4 mr-1 text-gray-400" />
                      <span className="text-sm">{timetable.school.name}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center space-x-2">
                      <Calendar className="h-4 w-4 text-gray-400" />
                      <div>
                        <div className="text-sm font-medium">{formatDate(timetable.startDate)}</div>
                        <div className="text-sm text-gray-500 flex items-center">
                          <Clock className="h-3 w-3 mr-1" />
                          {timetable.startTime}
                        </div>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center">
                      <MapPin className="h-4 w-4 mr-1 text-gray-400" />
                      <div>
                        <div className="text-sm font-medium">{timetable.venue.name}</div>
                        {timetable.venue.address && (
                          <div className="text-xs text-gray-500">{timetable.venue.address}</div>
                        )}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    {getStatusBadge(timetable.status)}
                  </TableCell>
                  <TableCell>
                    {getPaymentStatusBadge(timetable.paymentStatus)}
                  </TableCell>
                  <TableCell>
                    <div className="font-medium">
                      {formatCurrency(timetable.examinerCost || 0)}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-2">
                      <Link href={`/timetables/${timetable.id}/preview`}>
                        <Button
                          size="sm"
                          variant="outline"
                          data-testid={`button-view-timetable-${timetable.id}`}
                        >
                          <Eye className="h-4 w-4 mr-1" />
                          View
                        </Button>
                      </Link>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {timetables.length === 0 && (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-8 text-gray-500">
                    <div className="flex flex-col items-center space-y-2">
                      <Calendar className="h-8 w-8 text-gray-300" />
                      <p>No examination timetables assigned yet</p>
                      <p className="text-sm">Timetables will appear here when you're assigned as an examiner</p>
                    </div>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}