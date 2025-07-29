import { useQuery } from "@tanstack/react-query";
import { useParams, Link } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Calendar, Clock, MapPin, Users, GraduationCap, ArrowLeft, Building2, CheckSquare } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useEffect } from "react";

type TimetableDetails = {
  id: string;
  name: string;
  startDate: string;
  startTime: string;
  numberOfDays: number;
  status: string;
  school: {
    id: string;
    name: string;
  };
  venue: {
    id: string;
    name: string;
    address: string;
  };
  slots: Array<{
    id: string;
    day: number;
    startTime: string;
    endTime: string;
    type: 'exam' | 'break' | 'lunch';
    qualification?: {
      id: string;
      name: string;
      level: string;
      genre: string;
      duration: number;
      maxStudents: number;
    };
    assignments: Array<{
      id: string;
      order: number;
      student: {
        id: string;
        studentId: string;
        firstName: string;
        lastName: string;
        dateOfBirth: string;
      };
    }>;
  }>;
};

function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString('en-GB', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
}

function formatTime(timeString: string): string {
  return new Date(`2000-01-01T${timeString}`).toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  });
}

function getStatusColor(status: string): string {
  switch (status) {
    case 'draft': return 'bg-gray-100 text-gray-800';
    case 'submitted': return 'bg-blue-100 text-blue-800';
    case 'approved': return 'bg-green-100 text-green-800';
    case 'examiner_assigned': return 'bg-purple-100 text-purple-800';
    case 'assessed': return 'bg-orange-100 text-orange-800';
    case 'completed': return 'bg-emerald-100 text-emerald-800';
    default: return 'bg-gray-100 text-gray-800';
  }
}

function getStatusLabel(status: string): string {
  switch (status) {
    case 'draft': return 'Draft';
    case 'submitted': return 'Pending Approval';
    case 'approved': return 'Approved';
    case 'examiner_assigned': return 'Examiner Assigned';
    case 'assessed': return 'Assessed';
    case 'completed': return 'Completed';
    default: return status;
  }
}

export default function ExaminerTimetableView() {
  const { id } = useParams();
  const { user } = useAuth();
  const { toast } = useToast();

  // Check if user has examiner role
  useEffect(() => {
    if (user && !user.roles?.includes("examiner") && user.role !== "examiner") {
      toast({
        title: "Unauthorized",
        description: "You don't have permission to access this page.",
        variant: "destructive",
      });
    }
  }, [user, toast]);

  const { data: timetable, isLoading } = useQuery<TimetableDetails>({
    queryKey: ["/api/timetables", id, "examiner-view"],
    queryFn: () => fetch(`/api/timetables/${id}/examiner-view`).then(res => res.json()),
    enabled: !!id && (user?.roles?.includes("examiner") || user?.role === "examiner"),
  });

  if (isLoading) {
    return (
      <div className="container mx-auto p-6">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-gray-200 rounded w-1/3"></div>
          <div className="h-32 bg-gray-200 rounded"></div>
          <div className="h-64 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  if (!timetable) {
    return (
      <div className="container mx-auto p-6">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Timetable Not Found</h1>
          <p className="text-gray-600 mb-6">The requested timetable could not be found.</p>
          <Link href="/examiner-dashboard">
            <Button variant="outline" data-testid="button-back-dashboard">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Dashboard
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  // Group slots by day
  const slotsByDay = (timetable?.slots || []).reduce((acc, slot) => {
    if (!acc[slot.day]) {
      acc[slot.day] = [];
    }
    acc[slot.day].push(slot);
    return acc;
  }, {} as Record<number, any[]>);

  // Sort slots within each day by start time
  Object.keys(slotsByDay).forEach(day => {
    slotsByDay[parseInt(day)].sort((a, b) => a.startTime.localeCompare(b.startTime));
  });

  return (
    <div className="container mx-auto p-6 space-y-6" data-testid="examiner-timetable-view">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <div className="flex items-center space-x-2">
            <Link href="/examiner-dashboard">
              <Button variant="ghost" size="sm" data-testid="button-back">
                <ArrowLeft className="h-4 w-4 mr-1" />
                Back
              </Button>
            </Link>
            <h1 className="text-3xl font-bold text-gray-900" data-testid="text-timetable-name">
              {timetable.name}
            </h1>
          </div>
          <p className="text-lg text-gray-600" data-testid="text-school-name">
            {timetable.school?.name || 'School information unavailable'}
          </p>
        </div>
        <div className="flex items-center space-x-3">
          <Button 
            variant="default"
            size="lg"
            data-testid="button-marking"
            onClick={() => {
              // TODO: Define marking logic
              console.log("Marking button clicked for timetable:", timetable.id);
            }}
          >
            <CheckSquare className="h-5 w-5 mr-2" />
            Start Marking
          </Button>
          <Badge className={getStatusColor(timetable.status)} data-testid="badge-status">
            {getStatusLabel(timetable.status)}
          </Badge>
        </div>
      </div>

      {/* Timetable Overview */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Calendar className="h-5 w-5 mr-2" />
            Examination Details
          </CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="space-y-3">
            <div className="flex items-center space-x-2">
              <Calendar className="h-4 w-4 text-gray-500" />
              <div>
                <p className="text-sm font-medium text-gray-500">Start Date</p>
                <p className="font-medium" data-testid="text-start-date">
                  {formatDate(timetable.startDate)}
                </p>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <Clock className="h-4 w-4 text-gray-500" />
              <div>
                <p className="text-sm font-medium text-gray-500">Start Time</p>
                <p className="font-medium" data-testid="text-start-time">
                  {formatTime(timetable.startTime)}
                </p>
              </div>
            </div>
          </div>
          
          <div className="space-y-3">
            <div className="flex items-center space-x-2">
              <Calendar className="h-4 w-4 text-gray-500" />
              <div>
                <p className="text-sm font-medium text-gray-500">Duration</p>
                <p className="font-medium" data-testid="text-duration">
                  {timetable.numberOfDays} day{timetable.numberOfDays !== 1 ? 's' : ''}
                </p>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <Users className="h-4 w-4 text-gray-500" />
              <div>
                <p className="text-sm font-medium text-gray-500">Total Students</p>
                <p className="font-medium" data-testid="text-total-students">
                  {(timetable.slots || []).reduce((total, slot) => total + (slot.assignments || []).length, 0)}
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center space-x-2">
              <MapPin className="h-4 w-4 text-gray-500" />
              <div>
                <p className="text-sm font-medium text-gray-500">Venue</p>
                <p className="font-medium" data-testid="text-venue-name">{timetable.venue?.name || 'Venue information unavailable'}</p>
                {timetable.venue?.address && (
                  <p className="text-sm text-gray-600" data-testid="text-venue-address">
                    {timetable.venue.address}
                  </p>
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Daily Schedule */}
      <div className="space-y-6">
        <h2 className="text-2xl font-bold text-gray-900">Examination Schedule</h2>
        
        {Object.entries(slotsByDay)
          .sort(([a], [b]) => parseInt(a) - parseInt(b))
          .map(([day, slots]) => {
            const dayNumber = parseInt(day);
            const examDate = new Date(timetable.startDate);
            examDate.setDate(examDate.getDate() + dayNumber - 1);
            
            return (
              <Card key={day}>
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    <span>Day {dayNumber} - {formatDate(examDate.toISOString().split('T')[0])}</span>
                    <Badge variant="outline">
                      {slots.filter(s => s.type === 'exam').length} Exam{slots.filter(s => s.type === 'exam').length !== 1 ? 's' : ''}
                    </Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {slots.map((slot, index) => (
                    <div key={slot.id}>
                      {index > 0 && <Separator />}
                      
                      {slot.type === 'exam' && slot.qualification ? (
                        <div className="space-y-4">
                          {/* Exam Slot Header */}
                          <div className="flex items-center justify-between">
                            <div className="flex items-center space-x-3">
                              <div className="flex items-center space-x-2">
                                <Clock className="h-4 w-4 text-gray-500" />
                                <span className="font-medium">
                                  {formatTime(slot.startTime)} - {formatTime(slot.endTime)}
                                </span>
                              </div>
                              <div className="flex items-center space-x-2">
                                <GraduationCap className="h-4 w-4 text-blue-500" />
                                <span className="font-medium text-blue-700">
                                  {slot.qualification.genre} {slot.qualification.level}
                                </span>
                              </div>
                            </div>
                            <Badge variant="secondary">
                              {slot.assignments.length} student{slot.assignments.length !== 1 ? 's' : ''}
                            </Badge>
                          </div>
                          
                          {/* Students List */}
                          {slot.assignments.length > 0 && (
                            <div className="pl-6 space-y-2">
                              <p className="text-sm font-medium text-gray-700">Students:</p>
                              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                                {slot.assignments
                                  .sort((a, b) => a.order - b.order)
                                  .map((assignment) => (
                                    <div
                                      key={assignment.id}
                                      className="flex items-center space-x-2 p-2 bg-gray-50 rounded-md"
                                    >
                                      <div className="w-6 h-6 bg-blue-100 text-blue-700 rounded-full flex items-center justify-center text-xs font-medium">
                                        {assignment.order}
                                      </div>
                                      <div className="flex-1 min-w-0">
                                        <p className="text-sm font-medium text-gray-900 truncate">
                                          {assignment.student.firstName} {assignment.student.lastName}
                                        </p>
                                        <p className="text-xs text-gray-500">
                                          ID: {assignment.student.studentId}
                                        </p>
                                      </div>
                                      <Button
                                        size="sm"
                                        variant="outline"
                                        className="ml-2 h-6 px-2 text-xs"
                                        data-testid={`button-mark-student-${assignment.student.id}`}
                                        onClick={() => {
                                          // TODO: Define individual student marking logic
                                          console.log("Mark student:", assignment.student.id);
                                        }}
                                      >
                                        Mark
                                      </Button>
                                    </div>
                                  ))}
                              </div>
                            </div>
                          )}
                        </div>
                      ) : (
                        /* Break/Lunch Slot */
                        <div className="flex items-center space-x-3 py-2">
                          <div className="flex items-center space-x-2">
                            <Clock className="h-4 w-4 text-gray-400" />
                            <span className="text-gray-600">
                              {formatTime(slot.startTime)} - {formatTime(slot.endTime)}
                            </span>
                          </div>
                          <Badge variant="outline" className="capitalize">
                            {slot.type}
                          </Badge>
                        </div>
                      )}
                    </div>
                  ))}
                </CardContent>
              </Card>
            );
          })}
      </div>
    </div>
  );
}