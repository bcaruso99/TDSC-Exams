import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { 
  Calendar, 
  MapPin, 
  School, 
  Users, 
  ClipboardCheck,
  BookOpen,
  CheckCircle2,
  Clock
} from "lucide-react";
import { format } from "date-fns";

interface ExaminerTimetable {
  id: string;
  name: string;
  startDate: string;
  startTime: string;
  numberOfDays: number;
  status: string;
  createdAt: string;
  schoolName: string;
  venueName: string;
}

interface StudentForMarking {
  slotAssignmentId: string;
  student: {
    id: string;
    studentId: string;
    firstName: string;
    lastName: string;
  };
  qualification: {
    id: string;
    level: string;
    genre: string;
    assessmentType: string;
  };
  slot: {
    id: string;
    startTime: string;
    type: string;
  };
  markscheme?: {
    id: string;
    name: string;
    sections: Array<{
      id: string;
      name: string;
      targetScore: number;
      sortOrder: number;
    }>;
  };
  marks?: Array<{
    id: string;
    sectionId: string;
    marksAwarded: number | null;
    isAbsent: boolean;
    comments: string | null;
  }>;
  result?: {
    id: string;
    totalMarks: number | null;
    finalGrade: string | null;
    isAbsent: boolean;
    isFinalized: boolean;
  };
}

export default function ExaminerDashboard() {
  const [selectedTimetableId, setSelectedTimetableId] = useState<string>("");

  // Fetch examiner's assigned timetables
  const { data: timetables = [], isLoading: timetablesLoading } = useQuery<ExaminerTimetable[]>({
    queryKey: ["/api/examiner/timetables"],
  });

  // Fetch students for marking from selected timetable
  const { data: students = [], isLoading: studentsLoading } = useQuery<StudentForMarking[]>({
    queryKey: ["/api/examiner/timetables", selectedTimetableId, "students"],
    enabled: !!selectedTimetableId,
  });

  const selectedTimetable = timetables.find(t => t.id === selectedTimetableId);

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case "approved":
        return "bg-green-100 text-green-800 dark:bg-green-800 dark:text-green-100";
      case "examiner_assigned":
        return "bg-blue-100 text-blue-800 dark:bg-blue-800 dark:text-blue-100";
      case "assessed":
        return "bg-purple-100 text-purple-800 dark:bg-purple-800 dark:text-purple-100";
      case "completed":
        return "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-100";
      default:
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-800 dark:text-yellow-100";
    }
  };

  const formatStatus = (status: string) => {
    return status.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  };

  return (
    <div className="container mx-auto p-6 space-y-6" data-testid="page-examiner-dashboard">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold" data-testid="text-page-title">Examiner Dashboard</h1>
          <p className="text-muted-foreground">Manage your assigned examinations and student assessments</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Examinations</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="stat-total-exams">{timetables.length}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending Assessment</CardTitle>
            <ClipboardCheck className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="stat-pending-assessment">
              {timetables.filter(t => t.status === "examiner_assigned").length}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Students to Mark</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="stat-students-to-mark">
              {selectedTimetableId ? students.length : "-"}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Assigned Timetables */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BookOpen className="h-5 w-5" />
              Assigned Examinations
            </CardTitle>
          </CardHeader>
          <CardContent>
            {timetablesLoading ? (
              <div data-testid="text-loading-timetables">Loading examinations...</div>
            ) : timetables.length > 0 ? (
              <div className="space-y-4">
                {timetables.map((timetable) => (
                  <Card 
                    key={timetable.id} 
                    className={`cursor-pointer transition-colors ${
                      selectedTimetableId === timetable.id 
                        ? "ring-2 ring-primary bg-muted/50" 
                        : "hover:bg-muted/30"
                    }`}
                    onClick={() => setSelectedTimetableId(timetable.id)}
                    data-testid={`card-timetable-${timetable.id}`}
                  >
                    <CardContent className="p-4">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <h3 className="font-semibold text-sm" data-testid={`text-timetable-title-${timetable.id}`}>
                            {timetable.name}
                          </h3>
                          <Badge className={getStatusColor(timetable.status)} data-testid={`badge-status-${timetable.id}`}>
                            {formatStatus(timetable.status)}
                          </Badge>
                        </div>
                        
                        <div className="flex items-center gap-4 text-xs text-muted-foreground">
                          <div className="flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            <span data-testid={`text-exam-date-${timetable.id}`}>
                              {format(new Date(timetable.startDate), "PPP")}
                            </span>
                          </div>
                        </div>
                        
                        <div className="flex items-center gap-1 text-xs text-muted-foreground">
                          <School className="h-3 w-3" />
                          <span data-testid={`text-school-${timetable.id}`}>{timetable.schoolName}</span>
                        </div>
                        
                        <div className="flex items-center gap-1 text-xs text-muted-foreground">
                          <MapPin className="h-3 w-3" />
                          <span data-testid={`text-venue-${timetable.id}`}>{timetable.venueName}</span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <BookOpen className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground" data-testid="text-no-timetables">
                  No examinations assigned yet
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Students for Marking */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                Students to Mark
              </div>
              {selectedTimetable && (
                <Link href={`/examiner/marking/${selectedTimetableId}`}>
                  <Button size="sm" data-testid="button-start-marking">
                    <ClipboardCheck className="h-4 w-4 mr-2" />
                    Start Marking
                  </Button>
                </Link>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {!selectedTimetableId ? (
              <div className="text-center py-8">
                <Clock className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground" data-testid="text-select-timetable">
                  Select an examination to view students
                </p>
              </div>
            ) : studentsLoading ? (
              <div data-testid="text-loading-students">Loading students...</div>
            ) : students.length > 0 ? (
              <div className="space-y-3">
                <div className="text-sm font-medium text-muted-foreground mb-3">
                  {selectedTimetable?.name}
                </div>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-xs">Student</TableHead>
                      <TableHead className="text-xs">ID</TableHead>
                      <TableHead className="text-xs">Qualification</TableHead>
                      <TableHead className="text-xs">Time</TableHead>
                      <TableHead className="text-xs">Score</TableHead>
                      <TableHead className="text-xs">Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {students
                      .sort((a, b) => a.slot.startTime.localeCompare(b.slot.startTime))
                      .map((student) => (
                        <TableRow key={student.slotAssignmentId} data-testid={`row-student-${student.slotAssignmentId}`}>
                          <TableCell className="text-xs" data-testid={`cell-student-name-${student.slotAssignmentId}`}>
                            {student.student.firstName} {student.student.lastName}
                          </TableCell>
                          <TableCell className="text-xs" data-testid={`cell-student-id-${student.slotAssignmentId}`}>
                            {student.student.studentId}
                          </TableCell>
                          <TableCell className="text-xs" data-testid={`cell-qualification-${student.slotAssignmentId}`}>
                            {student.qualification.level} {student.qualification.genre}
                          </TableCell>
                          <TableCell className="text-xs" data-testid={`cell-time-${student.slotAssignmentId}`}>
                            {format(new Date(`2000-01-01T${student.slot.startTime}`), "HH:mm")}
                          </TableCell>
                          <TableCell className="text-xs" data-testid={`cell-score-${student.slotAssignmentId}`}>
                            {student.result ? (
                              student.result.isAbsent ? (
                                <span className="text-red-600 font-medium">Absent</span>
                              ) : (
                                <span className="text-primary font-medium">
                                  {student.result.totalMarks || 0}/{student.markscheme?.sections?.reduce((sum, section) => sum + section.targetScore, 0) || 0}
                                </span>
                              )
                            ) : (
                              <span className="text-muted-foreground">Not marked</span>
                            )}
                          </TableCell>
                          <TableCell className="text-xs" data-testid={`cell-status-${student.slotAssignmentId}`}>
                            {student.result ? (
                              student.result.finalGrade ? (
                                <Badge variant="default" className="text-xs">
                                  {student.result.finalGrade}
                                </Badge>
                              ) : student.result.isFinalized ? (
                                <Badge variant="outline" className="text-xs">
                                  Finalized
                                </Badge>
                              ) : (
                                <Badge variant="secondary" className="text-xs">
                                  Marked
                                </Badge>
                              )
                            ) : (
                              <Badge variant="outline" className="text-xs text-muted-foreground">
                                Pending
                              </Badge>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                  </TableBody>
                </Table>
              </div>
            ) : (
              <div className="text-center py-8">
                <Users className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground" data-testid="text-no-students">
                  No students found for this examination
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}