import { useQuery } from "@tanstack/react-query";
import { useParams, Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ArrowLeft, User, Calendar, Mail, Phone, Award, CheckCircle, XCircle, ArrowRightLeft } from "lucide-react";
import { format } from "date-fns";
import type { Student } from "@shared/schema";
import { useAuth } from "@/hooks/useAuth";
import { useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";

interface StudentExamHistory {
  id: string;
  qualificationLevel: string;
  qualificationGenre: string;
  examDate: string;
  examinerName: string;
  timetableName: string;
  schoolName: string;
  status: 'completed' | 'scheduled' | 'cancelled';
  dayNumber?: number;
  totalMarks?: number;
  finalGrade?: string;
  isAbsent?: boolean;
  isFinalized?: boolean;
  totalMarks?: number;
  finalGrade?: string;
  isAbsent?: boolean;
  isFinalized?: boolean;
}

interface StudentTransferHistory {
  id: string;
  transferCode: string;
  status: 'pending' | 'approved' | 'rejected';
  requestDate: string;
  responseDate?: string;
  notes?: string;
  fromSchoolName: string;
  toSchoolName?: string;
  respondedByName?: string;
}

interface StudentPreviewData {
  id: string;
  studentId: string;
  firstName: string;
  lastName: string;
  dateOfBirth?: string;
  email?: string;
  phone?: string;
  isActive: boolean;
  examHistory: StudentExamHistory[];
  transferHistory: StudentTransferHistory[];
  qualifications: Array<{
    level: string;
    genre: string;
  }>;
  school: {
    name: string;
  };
}

export default function StudentPreview() {
  const { id } = useParams<{ id: string }>();
  const { toast } = useToast();
  const { isAuthenticated, isLoading: authLoading } = useAuth();

  // Redirect to home if not authenticated
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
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
  }, [isAuthenticated, authLoading, toast]);

  const { data: student, isLoading, error } = useQuery({
    queryKey: ["/api/students", id],
    enabled: !!id && isAuthenticated,
    retry: (failureCount, error) => {
      if (isUnauthorizedError(error as Error)) {
        return false;
      }
      return failureCount < 3;
    },
  });

  if (authLoading || isLoading) {
    return (
      <div className="container mx-auto p-6 space-y-6">
        <div className="flex items-center space-x-4">
          <div className="h-6 w-6 bg-gray-200 rounded animate-pulse"></div>
          <div className="h-8 w-48 bg-gray-200 rounded animate-pulse"></div>
        </div>
        <div className="grid gap-6 md:grid-cols-2">
          <Card>
            <CardHeader>
              <div className="h-6 w-32 bg-gray-200 rounded animate-pulse"></div>
            </CardHeader>
            <CardContent className="space-y-4">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="flex justify-between">
                  <div className="h-4 w-24 bg-gray-200 rounded animate-pulse"></div>
                  <div className="h-4 w-32 bg-gray-200 rounded animate-pulse"></div>
                </div>
              ))}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <div className="h-6 w-40 bg-gray-200 rounded animate-pulse"></div>
            </CardHeader>
            <CardContent>
              <div className="h-64 bg-gray-200 rounded animate-pulse"></div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  if (error) {
    if (isUnauthorizedError(error as Error)) {
      return null; // Will redirect via useEffect
    }
    return (
      <div className="container mx-auto p-6">
        <Card>
          <CardContent className="p-6 text-center">
            <p className="text-red-600">Error loading student: {(error as Error).message}</p>
            <Link href="/students">
              <Button variant="outline" className="mt-4">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Students
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!student) {
    return (
      <div className="container mx-auto p-6">
        <Card>
          <CardContent className="p-6 text-center">
            <p>Student not found</p>
            <Link href="/students">
              <Button variant="outline" className="mt-4">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Students
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  const formatDate = (dateString: string) => {
    try {
      return format(new Date(dateString), "dd/MM/yyyy");
    } catch {
      return dateString;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'completed':
        return <Badge variant="default" className="bg-green-100 text-green-800"><CheckCircle className="h-3 w-3 mr-1" />Completed</Badge>;
      case 'scheduled':
        return <Badge variant="secondary"><Calendar className="h-3 w-3 mr-1" />Scheduled</Badge>;
      case 'cancelled':
        return <Badge variant="destructive"><XCircle className="h-3 w-3 mr-1" />Cancelled</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  // Sort exam history by date (most recent first)
  const sortedExamHistory = student.examHistory?.sort((a, b) => 
    new Date(b.examDate).getTime() - new Date(a.examDate).getTime()
  ) || [];

  return (
    <div className="container mx-auto p-6 space-y-6" data-testid="page-student-preview">
      <div className="flex items-center space-x-4">
        <Link href="/students">
          <Button variant="ghost" size="sm" data-testid="button-back-to-students">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Students
          </Button>
        </Link>
        <h1 className="text-3xl font-bold">Student Details</h1>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Student Information */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <User className="h-5 w-5 mr-2" />
              Student Information
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex justify-between">
              <span className="font-medium">Student ID:</span>
              <span className="font-mono text-sm bg-gray-100 px-2 py-1 rounded" data-testid="text-student-id">
                {student.studentId}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="font-medium">Name:</span>
              <span data-testid="text-student-name">
                {student.firstName} {student.lastName}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="font-medium">School:</span>
              <span data-testid="text-school-name">{student.school?.name || 'Unknown'}</span>
            </div>
            {student.dateOfBirth && (
              <div className="flex justify-between">
                <span className="font-medium">Date of Birth:</span>
                <span data-testid="text-date-of-birth">{formatDate(student.dateOfBirth)}</span>
              </div>
            )}
            {student.email && (
              <div className="flex justify-between">
                <span className="font-medium">Email:</span>
                <a 
                  href={`mailto:${student.email}`} 
                  className="text-blue-600 hover:underline flex items-center"
                  data-testid="link-student-email"
                >
                  <Mail className="h-4 w-4 mr-1" />
                  {student.email}
                </a>
              </div>
            )}
            {student.phone && (
              <div className="flex justify-between">
                <span className="font-medium">Phone:</span>
                <a 
                  href={`tel:${student.phone}`} 
                  className="text-blue-600 hover:underline flex items-center"
                  data-testid="link-student-phone"
                >
                  <Phone className="h-4 w-4 mr-1" />
                  {student.phone}
                </a>
              </div>
            )}
            <div className="flex justify-between">
              <span className="font-medium">Status:</span>
              <span data-testid="text-student-status">
                {student.isActive ? (
                  <Badge variant="default" className="bg-green-100 text-green-800">Active</Badge>
                ) : (
                  <Badge variant="secondary">Inactive</Badge>
                )}
              </span>
            </div>
          </CardContent>
        </Card>

        {/* Current Qualifications */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Award className="h-5 w-5 mr-2" />
              Current Qualifications
            </CardTitle>
          </CardHeader>
          <CardContent>
            {student.qualifications && student.qualifications.length > 0 ? (
              <div className="space-y-2">
                {student.qualifications.map((qual: any, index: number) => (
                  <div key={index} className="flex justify-between items-center p-2 bg-gray-50 rounded">
                    <span className="font-medium">{qual.level}</span>
                    <Badge variant="outline">{qual.genre}</Badge>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-500 text-center py-4">No qualifications assigned</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Exam History */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Calendar className="h-5 w-5 mr-2" />
            Exam History ({sortedExamHistory.length} exams)
          </CardTitle>
        </CardHeader>
        <CardContent>
          {sortedExamHistory.length > 0 ? (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Qualification</TableHead>
                    <TableHead>School</TableHead>
                    <TableHead>Examiner</TableHead>
                    <TableHead>Total Marks</TableHead>
                    <TableHead>Final Grade</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sortedExamHistory.map((exam) => (
                    <TableRow key={exam.id} data-testid={`row-exam-${exam.id}`}>
                      <TableCell data-testid={`text-exam-date-${exam.id}`}>
                        <div>
                          {formatDate(exam.examDate)}
                          {exam.dayNumber && (
                            <div className="text-xs text-gray-500">Day {exam.dayNumber}</div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell data-testid={`text-exam-qualification-${exam.id}`}>
                        <div>
                          <div className="font-medium">{exam.qualificationLevel}</div>
                          <div className="text-sm text-gray-500">{exam.qualificationGenre}</div>
                        </div>
                      </TableCell>
                      <TableCell data-testid={`text-exam-school-${exam.id}`}>
                        {exam.schoolName}
                      </TableCell>
                      <TableCell data-testid={`text-exam-examiner-${exam.id}`}>
                        {exam.examinerName || 'Not assigned'}
                      </TableCell>
                      <TableCell data-testid={`text-exam-marks-${exam.id}`}>
                        {exam.isAbsent ? (
                          <Badge variant="outline" className="text-red-600">Absent</Badge>
                        ) : exam.totalMarks !== null && exam.totalMarks !== undefined ? (
                          <span className="font-medium">{exam.totalMarks}</span>
                        ) : (
                          <span className="text-gray-500">-</span>
                        )}
                      </TableCell>
                      <TableCell data-testid={`text-exam-grade-${exam.id}`}>
                        {exam.isAbsent ? (
                          <span className="text-red-600">-</span>
                        ) : exam.finalGrade ? (
                          <Badge variant="default" className="bg-green-100 text-green-800">
                            {exam.finalGrade}
                          </Badge>
                        ) : exam.isFinalized === false && exam.totalMarks !== null ? (
                          <Badge variant="outline" className="text-yellow-600">Pending</Badge>
                        ) : (
                          <span className="text-gray-500">-</span>
                        )}
                      </TableCell>
                      <TableCell data-testid={`badge-exam-status-${exam.id}`}>
                        {getStatusBadge(exam.status)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              <Calendar className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No exam history available</p>
              <p className="text-sm">This student hasn't taken any exams yet</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Transfer History */}
      {student.transferHistory && student.transferHistory.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <ArrowRightLeft className="h-5 w-5 mr-2" />
              Transfer History ({student.transferHistory.length} transfers)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Transfer Code</TableHead>
                    <TableHead>From School</TableHead>
                    <TableHead>To School</TableHead>
                    <TableHead>Reason</TableHead>
                    <TableHead>Request Date</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Response Date</TableHead>
                    <TableHead>Notes</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {student.transferHistory.map((transfer) => (
                    <TableRow key={transfer.id} data-testid={`row-transfer-${transfer.id}`}>
                      <TableCell data-testid={`text-transfer-code-${transfer.id}`}>
                        <span className="font-mono text-sm bg-gray-100 px-2 py-1 rounded">
                          {transfer.transferCode}
                        </span>
                      </TableCell>
                      <TableCell data-testid={`text-from-school-${transfer.id}`}>
                        {transfer.fromSchoolName}
                      </TableCell>
                      <TableCell data-testid={`text-to-school-${transfer.id}`}>
                        {transfer.toSchoolName || 'Not specified'}
                      </TableCell>
                      <TableCell data-testid={`text-reason-${transfer.id}`}>
                        <div className="max-w-xs truncate" title={transfer.reason}>
                          {transfer.reason}
                        </div>
                      </TableCell>
                      <TableCell data-testid={`text-request-date-${transfer.id}`}>
                        {formatDate(transfer.requestDate)}
                      </TableCell>
                      <TableCell data-testid={`badge-transfer-status-${transfer.id}`}>
                        <Badge 
                          variant={
                            transfer.status === 'pending' ? 'secondary' :
                            transfer.status === 'approved' ? 'default' : 'destructive'
                          }
                        >
                          {transfer.status}
                        </Badge>
                      </TableCell>
                      <TableCell data-testid={`text-response-date-${transfer.id}`}>
                        {transfer.responseDate ? formatDate(transfer.responseDate) : '-'}
                      </TableCell>
                      <TableCell data-testid={`text-transfer-notes-${transfer.id}`}>
                        {transfer.notes ? (
                          <div className="max-w-xs truncate" title={transfer.notes}>
                            {transfer.notes}
                          </div>
                        ) : '-'}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}