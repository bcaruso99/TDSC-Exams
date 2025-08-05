import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useParams } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Calendar, Clock, Users, MapPin, Download, Eye, ArrowLeft, UserCheck } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { Link } from "wouter";
import { format, parseISO } from "date-fns";

interface TimetablePreview {
  id: string;
  name: string;
  examDate: string;
  venue: {
    id: string;
    name: string;
    address: string;
  };
  school: {
    id: string;
    name: string;
    address: string;
    phone: string;
    email: string;
  };
  examiner?: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
  };
  days: number;
  status: string;
  totalFee: number;
  slots: Array<{
    id: string;
    day: number;
    startTime: string;
    duration: number;
    qualification: {
      level: string;
      genre: string;
    };
    students: Array<{
      id: string;
      studentId: string;
      firstName: string;
      lastName: string;
      sequenceNumber: number;
    }>;
  }>;
}

export default function TimetablePreview() {
  const { id } = useParams();
  const { user } = useAuth();
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  
  // Check if user is an examiner (should not see financial information)
  const isExaminer = user?.role === "examiner" || user?.roles?.includes("examiner");

  const { data: timetable, isLoading } = useQuery<TimetablePreview>({
    queryKey: [`/api/timetables/${id}/preview`],
    retry: false,
  });

  // Fetch payment balance data (only for non-examiners)
  const { data: balance } = useQuery<{
    totalFees: number;
    totalPaid: number;
    balance: number;
  }>({
    queryKey: [`/api/timetables/${id}/balance`],
    retry: false,
    enabled: !!id && !isExaminer,
  });

  const generatePDF = async () => {
    if (!timetable) return;
    
    setIsGeneratingPdf(true);
    try {
      const response = await fetch(`/api/timetables/${id}/pdf`, {
        method: 'GET',
        headers: {
          'Accept': 'application/pdf',
        },
      });

      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${timetable.name.replace(/\s+/g, '_')}_Timetable.pdf`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
      } else {
        console.error('Failed to generate PDF');
      }
    } catch (error) {
      console.error('Error generating PDF:', error);
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const formatCurrency = (cents: number) => {
    return new Intl.NumberFormat("en-GB", {
      style: "currency",
      currency: "GBP",
    }).format(cents / 100);
  };

  const formatTime = (timeString: string) => {
    const [hours, minutes] = timeString.split(':');
    const date = new Date();
    date.setHours(parseInt(hours), parseInt(minutes));
    return format(date, 'HH:mm');
  };

  const formatDuration = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hours > 0) {
      return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
    }
    return `${mins}m`;
  };

  const getStatusDisplay = (status: string) => {
    switch (status) {
      case "draft": return "Draft";
      case "pending_approval": return "Pending Approval"; 
      case "submitted": return "Submitted";
      case "approved": return "Approved";
      case "rejected": return "Rejected";
      case "examiner_assigned": return "Examiner Assigned";
      case "assessed": return "Assessed";
      case "completed": return "Completed";
      default: return status.charAt(0).toUpperCase() + status.slice(1);
    }
  };

  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case "draft": return "bg-gray-50 text-gray-700 border-gray-200";
      case "pending_approval": return "bg-blue-50 text-blue-700 border-blue-200";
      case "submitted": return "bg-blue-50 text-blue-700 border-blue-200";
      case "approved": return "bg-green-50 text-green-700 border-green-200";
      case "rejected": return "bg-red-50 text-red-700 border-red-200";
      case "examiner_assigned": return "bg-purple-50 text-purple-700 border-purple-200";
      case "assessed": return "bg-orange-50 text-orange-700 border-orange-200";
      case "completed": return "bg-emerald-50 text-emerald-700 border-emerald-200";
      default: return "bg-gray-50 text-gray-700 border-gray-200";
    }
  };

  const groupSlotsByDay = (slots: TimetablePreview['slots']) => {
    const grouped: { [key: number]: TimetablePreview['slots'] } = {};
    slots.forEach(slot => {
      if (!grouped[slot.day]) {
        grouped[slot.day] = [];
      }
      grouped[slot.day].push(slot);
    });

    // Sort slots within each day by start time
    Object.keys(grouped).forEach(day => {
      grouped[parseInt(day)].sort((a, b) => a.startTime.localeCompare(b.startTime));
    });

    return grouped;
  };

  if (isLoading) {
    return (
      <div className="container mx-auto py-8">
        <div className="flex items-center justify-center h-64">
          <div className="text-lg">Loading timetable preview...</div>
        </div>
      </div>
    );
  }

  if (!timetable) {
    return (
      <div className="container mx-auto py-8">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Timetable Not Found</h1>
          <p className="text-gray-600 mb-4">The requested timetable could not be found.</p>
          <Link href={isExaminer ? "/examiner-dashboard" : "/timetables"}>
            <Button>
              <ArrowLeft className="h-4 w-4 mr-2" />
              {isExaminer ? "Back to Dashboard" : "Back to Timetables"}
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  const slotsByDay = groupSlotsByDay(timetable.slots);

  return (
    <div className="container mx-auto py-8 space-y-6" data-testid="timetable-preview">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <Link href={isExaminer ? "/examiner-dashboard" : "/timetables"}>
            <Button variant="outline" size="sm">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">{timetable.name}</h1>
            <p className="text-gray-600">Timetable Preview</p>
          </div>
        </div>
        <div className="flex space-x-2">
          <Button 
            onClick={generatePDF}
            disabled={isGeneratingPdf}
            data-testid="button-generate-pdf"
          >
            <Download className="h-4 w-4 mr-2" />
            {isGeneratingPdf ? "Generating..." : "Download PDF"}
          </Button>
        </div>
      </div>

      {/* Timetable Information */}
      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-4 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Calendar className="h-5 w-5 mr-2" />
              Exam Details
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <span className="text-sm font-medium text-gray-500">Date:</span>
              <p className="font-medium">{format(parseISO(timetable.examDate), 'EEEE, MMMM do, yyyy')}</p>
            </div>
            <div>
              <span className="text-sm font-medium text-gray-500">Duration:</span>
              <p className="font-medium">{timetable.days} day{timetable.days !== 1 ? 's' : ''}</p>
            </div>
            <div>
              <span className="text-sm font-medium text-gray-500">Status:</span>
              <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${getStatusBadgeClass(timetable.status)}`}>
                {getStatusDisplay(timetable.status)}
              </span>
            </div>
            {!isExaminer && (
              <>
                <div>
                  <span className="text-sm font-medium text-gray-500">Total Fee:</span>
                  <p className="font-medium text-lg">{formatCurrency(timetable.totalFee)}</p>
                </div>
                {timetable.subjectToCashback && timetable.cashbackAmount && (
                  <div>
                    <span className="text-sm font-medium text-gray-500">Cashback Discount:</span>
                    <p className="font-medium text-lg text-green-600">-{formatCurrency(timetable.cashbackAmount)}</p>
                  </div>
                )}
                {balance && (
                  <>
                    <div>
                      <span className="text-sm font-medium text-gray-500">Total Paid:</span>
                      <p className="font-medium text-lg text-green-600">{formatCurrency(balance.totalPaid)}</p>
                    </div>
                    <div>
                      <span className="text-sm font-medium text-gray-500">Outstanding Balance:</span>
                      <p className={`font-medium text-lg ${balance.balance > 0 ? 'text-red-600' : 'text-green-600'}`}>
                        {formatCurrency(balance.balance)}
                      </p>
                    </div>
                  </>
                )}
              </>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <MapPin className="h-5 w-5 mr-2" />
              Venue
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <span className="text-sm font-medium text-gray-500">Name:</span>
              <p className="font-medium">{timetable.venue.name}</p>
            </div>
            <div>
              <span className="text-sm font-medium text-gray-500">Address:</span>
              <p className="font-medium">{timetable.venue.address}</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Users className="h-5 w-5 mr-2" />
              School
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <span className="text-sm font-medium text-gray-500">Name:</span>
              <p className="font-medium">{timetable.school.name}</p>
            </div>
            <div>
              <span className="text-sm font-medium text-gray-500">Contact:</span>
              <p className="font-medium">{timetable.school.phone}</p>
              <p className="text-sm text-gray-600">{timetable.school.email}</p>
            </div>
          </CardContent>
        </Card>

        {timetable.examiner && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <UserCheck className="h-5 w-5 mr-2" />
                Examiner
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <span className="text-sm font-medium text-gray-500">Name:</span>
                <p className="font-medium">{timetable.examiner.firstName} {timetable.examiner.lastName}</p>
              </div>
              <div>
                <span className="text-sm font-medium text-gray-500">Contact:</span>
                <p className="font-medium">{timetable.examiner.phone}</p>
                <p className="text-sm text-gray-600">{timetable.examiner.email}</p>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Examination Schedule */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Clock className="h-5 w-5 mr-2" />
            Examination Schedule
          </CardTitle>
        </CardHeader>
        <CardContent>
          {Object.keys(slotsByDay).length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              No examination slots scheduled
            </div>
          ) : (
            <div className="space-y-8">
              {Object.entries(slotsByDay)
                .sort(([a], [b]) => parseInt(a) - parseInt(b))
                .map(([day, slots]) => (
                  <div key={day} className="space-y-4">
                    <div className="flex items-center">
                      <h3 className="text-lg font-semibold text-gray-900">
                        Day {day}
                      </h3>
                      <Separator className="ml-4 flex-1" />
                    </div>
                    
                    <div className="grid gap-4">
                      {slots.map((slot) => (
                        <div
                          key={slot.id}
                          className="border rounded-lg p-4 bg-white shadow-sm"
                          data-testid={`slot-${slot.id}`}
                        >
                          <div className="flex items-start justify-between mb-3">
                            <div>
                              <h4 className="font-semibold text-gray-900">
                                {slot.qualification.level} {slot.qualification.genre}
                              </h4>
                              <div className="flex items-center text-sm text-gray-600 mt-1">
                                <Clock className="h-4 w-4 mr-1" />
                                {formatTime(slot.startTime)} ({formatDuration(slot.duration)})
                              </div>
                            </div>
                            <Badge variant="outline">
                              {slot.students.length} student{slot.students.length !== 1 ? 's' : ''}
                            </Badge>
                          </div>
                          
                          {slot.students.length > 0 ? (
                            <div className="space-y-2">
                              <h5 className="text-sm font-medium text-gray-700">Students:</h5>
                              <div className="space-y-1">
                                {slot.students.map((student) => (
                                  <div
                                    key={student.id}
                                    className="text-sm bg-gray-50 rounded px-2 py-1 flex items-center justify-between"
                                  >
                                    <span>
                                      {student.sequenceNumber}. {student.firstName} {student.lastName}
                                    </span>
                                    <span className="text-xs text-gray-500 font-mono">
                                      {student.studentId}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          ) : (
                            <div className="text-sm text-gray-500 italic">
                              No students assigned
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}