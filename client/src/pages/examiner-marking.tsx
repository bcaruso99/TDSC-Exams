import React, { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useRoute } from "wouter";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Checkbox } from "@/components/ui/checkbox";
import { 
  ArrowLeft, 
  Save, 
  CheckCircle2, 
  AlertCircle, 
  Users, 
  BookOpen,
  ClipboardCheck,
  FileText,
  User,
  Award,
  ChevronDown,
  ChevronRight,
  Info
} from "lucide-react";
import { Link } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";

interface MarkingStudent {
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
    examType: string;
  };
  markscheme?: {
    id: string;
    name: string;
    sections: Array<{
      id: string;
      name: string;
      description: string | null;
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

interface StudentMark {
  sectionId: string;
  marksAwarded: number | null;
  isAbsent: boolean;
  comments: string;
}

export default function ExaminerMarking() {
  const [, params] = useRoute("/examiner/marking/:timetableId");
  const timetableId = params?.timetableId;
  const { toast } = useToast();
  
  const [selectedStudentIndex, setSelectedStudentIndex] = useState(0);
  const [studentMarks, setStudentMarks] = useState<Record<string, Record<string, StudentMark>>>({});
  const [showSubmitDialog, setShowSubmitDialog] = useState(false);
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set());
  const [unsavedChanges, setUnsavedChanges] = useState<Set<string>>(new Set());
  const [showSavePrompt, setShowSavePrompt] = useState(false);
  const [pendingStudentIndex, setPendingStudentIndex] = useState<number | null>(null);

  // Fetch students for marking
  const { data: students = [], isLoading: studentsLoading, error: studentsError } = useQuery<MarkingStudent[]>({
    queryKey: [`/api/examiner/timetables/${timetableId}/students`],
    enabled: !!timetableId,
  });



  const selectedStudent = students && students.length > 0 ? students[selectedStudentIndex] : null;

  // Initialize marks for current student
  useEffect(() => {
    if (selectedStudent?.markscheme?.sections && !studentMarks[selectedStudent.slotAssignmentId]) {
      const initialMarks: Record<string, StudentMark> = {};
      
      // Check if student was previously marked as absent from the result
      const isStudentMarkedAbsent = selectedStudent.result?.isAbsent || false;
      
      // Initialize from existing marks if available
      if (selectedStudent.marks) {
        selectedStudent.marks.forEach(mark => {
          initialMarks[mark.sectionId] = {
            sectionId: mark.sectionId,
            marksAwarded: mark.marksAwarded,
            isAbsent: mark.isAbsent,
            comments: mark.comments || "",
          };
        });
      }
      
      // Fill in any missing sections
      selectedStudent.markscheme.sections.forEach(section => {
        if (!initialMarks[section.id]) {
          initialMarks[section.id] = {
            sectionId: section.id,
            marksAwarded: null,
            isAbsent: isStudentMarkedAbsent, // Set absence status from result if student was marked absent
            comments: "",
          };
        }
      });
      
      setStudentMarks(prev => ({
        ...prev,
        [selectedStudent.slotAssignmentId]: initialMarks,
      }));
    }
  }, [selectedStudent, studentMarks]);

  // Auto-scroll to keep selected student visible
  useEffect(() => {
    if (selectedStudentIndex >= 0) {
      const studentElement = document.querySelector(`[data-testid="card-student-${students[selectedStudentIndex]?.slotAssignmentId}"]`);
      if (studentElement) {
        studentElement.scrollIntoView({ 
          behavior: 'smooth', 
          block: 'nearest',
          inline: 'nearest'
        });
      }
    }
  }, [selectedStudentIndex, students]);

  // Update mark for current student with validation
  const updateMark = (sectionId: string, field: keyof StudentMark, value: any) => {
    if (!selectedStudent) return;
    
    // Validate marks awarded field
    if (field === 'marksAwarded' && value !== null) {
      const section = selectedStudent.markscheme?.sections.find(s => s.id === sectionId);
      if (section) {
        // Ensure value is within valid range (0 to section.targetScore)
        const numValue = parseInt(value);
        if (isNaN(numValue) || numValue < 0 || numValue > section.targetScore) {
          return; // Don't update if invalid
        }
        value = numValue;
      }
    }
    
    // Mark student as having unsaved changes
    setUnsavedChanges(prev => new Set(prev).add(selectedStudent.slotAssignmentId));
    
    setStudentMarks(prev => ({
      ...prev,
      [selectedStudent.slotAssignmentId]: {
        ...prev[selectedStudent.slotAssignmentId],
        [sectionId]: {
          ...prev[selectedStudent.slotAssignmentId]?.[sectionId],
          sectionId,
          marksAwarded: field === 'marksAwarded' ? value : prev[selectedStudent.slotAssignmentId]?.[sectionId]?.marksAwarded || null,
          isAbsent: field === 'isAbsent' ? value : prev[selectedStudent.slotAssignmentId]?.[sectionId]?.isAbsent || false,
          comments: field === 'comments' ? value : prev[selectedStudent.slotAssignmentId]?.[sectionId]?.comments || "",
        },
      },
    }));
  };

  // Save marks mutation
  const saveMarksMutation = useMutation({
    mutationFn: async ({ slotAssignmentId, marks }: { slotAssignmentId: string; marks: Record<string, StudentMark> }) => {
      const markEntries = Object.values(marks);
      
      for (const mark of markEntries) {
        await apiRequest("/api/marking/student-marks", "POST", {
          slotAssignmentId,
          sectionId: mark.sectionId,
          score: mark.marksAwarded || 0,
          isAbsent: mark.isAbsent,
          comments: mark.comments,
        });
      }
      
      // Calculate total marks and upsert result
      const totalMarks = markEntries.reduce((sum, mark) => {
        return sum + (mark.isAbsent ? 0 : (mark.marksAwarded || 0));
      }, 0);
      
      const isAbsent = markEntries.every(mark => mark.isAbsent);
      
      // Try to update existing result first, create if doesn't exist
      try {
        await apiRequest(`/api/marking/student-results/${slotAssignmentId}`, "PUT", {
          totalMarks: isAbsent ? null : totalMarks,
          isAbsent,
        });
      } catch (error) {
        // If result doesn't exist, create it
        await apiRequest("/api/marking/student-results", "POST", {
          slotAssignmentId,
          totalMarks: isAbsent ? null : totalMarks,
          isAbsent,
          finalGrade: null,
        });
      }
    },
    onSuccess: (_, { slotAssignmentId }) => {
      queryClient.invalidateQueries({ queryKey: ["/api/examiner/timetables", timetableId, "students"] });
      
      // Remove student from unsaved changes
      setUnsavedChanges(prev => {
        const newSet = new Set(prev);
        newSet.delete(slotAssignmentId);
        return newSet;
      });
      
      toast({
        title: "Success",
        description: "Marks saved successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error", 
        description: "Failed to save marks",
        variant: "destructive",
      });
    },
  });

  const handleSaveMarks = () => {
    if (!selectedStudent || !studentMarks[selectedStudent.slotAssignmentId]) return;
    
    saveMarksMutation.mutate({
      slotAssignmentId: selectedStudent.slotAssignmentId,
      marks: studentMarks[selectedStudent.slotAssignmentId],
    });
  };

  // Handle student switching with save prompt
  const handleStudentSwitch = (newIndex: number) => {
    if (!selectedStudent) {
      setSelectedStudentIndex(newIndex);
      return;
    }

    // Check if current student has unsaved changes
    if (unsavedChanges.has(selectedStudent.slotAssignmentId)) {
      setPendingStudentIndex(newIndex);
      setShowSavePrompt(true);
    } else {
      setSelectedStudentIndex(newIndex);
    }
  };

  // Save current student and switch
  const handleSaveAndSwitch = () => {
    if (selectedStudent && studentMarks[selectedStudent.slotAssignmentId]) {
      saveMarksMutation.mutate({
        slotAssignmentId: selectedStudent.slotAssignmentId,
        marks: studentMarks[selectedStudent.slotAssignmentId],
      });
    }
    
    if (pendingStudentIndex !== null) {
      setSelectedStudentIndex(pendingStudentIndex);
    }
    
    setShowSavePrompt(false);
    setPendingStudentIndex(null);
  };

  // Switch without saving
  const handleSwitchWithoutSaving = () => {
    if (pendingStudentIndex !== null) {
      setSelectedStudentIndex(pendingStudentIndex);
    }
    
    // Remove current student from unsaved changes
    if (selectedStudent) {
      setUnsavedChanges(prev => {
        const newSet = new Set(prev);
        newSet.delete(selectedStudent.slotAssignmentId);
        return newSet;
      });
    }
    
    setShowSavePrompt(false);
    setPendingStudentIndex(null);
  };

  // Calculate current student total score
  const getCurrentStudentTotalScore = () => {
    if (!selectedStudent || !studentMarks[selectedStudent.slotAssignmentId]) return 0;
    
    const marks = studentMarks[selectedStudent.slotAssignmentId];
    return Object.values(marks).reduce((total, mark) => {
      return total + (mark.isAbsent ? 0 : (mark.marksAwarded || 0));
    }, 0);
  };

  // Toggle section description visibility
  const toggleSectionExpansion = (sectionId: string) => {
    const newExpanded = new Set(expandedSections);
    if (newExpanded.has(sectionId)) {
      newExpanded.delete(sectionId);
    } else {
      newExpanded.add(sectionId);
    }
    setExpandedSections(newExpanded);
  };

  const handleMarkAsAbsent = (isAbsent: boolean) => {
    if (!selectedStudent?.markscheme?.sections) return;
    
    // Mark student as having unsaved changes
    setUnsavedChanges(prev => new Set(prev).add(selectedStudent.slotAssignmentId));
    
    const updatedMarks = { ...studentMarks[selectedStudent.slotAssignmentId] };
    selectedStudent.markscheme.sections.forEach(section => {
      updatedMarks[section.id] = {
        sectionId: section.id,
        isAbsent,
        marksAwarded: isAbsent ? null : updatedMarks[section.id]?.marksAwarded || null,
        comments: updatedMarks[section.id]?.comments || "",
      };
    });
    
    setStudentMarks(prev => ({
      ...prev,
      [selectedStudent.slotAssignmentId]: updatedMarks,
    }));
  };

  const getCurrentStudentMarks = () => {
    if (!selectedStudent) return {};
    return studentMarks[selectedStudent.slotAssignmentId] || {};
  };

  const getTotalMarks = () => {
    const marks = getCurrentStudentMarks();
    return Object.values(marks).reduce((sum, mark: StudentMark) => {
      return sum + (mark.isAbsent ? 0 : (mark.marksAwarded || 0));
    }, 0);
  };

  const getMaxPossibleMarks = () => {
    if (!selectedStudent?.markscheme?.sections) return 0;
    return selectedStudent.markscheme.sections.reduce((sum, section) => sum + section.targetScore, 0);
  };

  // Finalize results mutation
  const finalizeResultsMutation = useMutation({
    mutationFn: async () => {
      return apiRequest(`/api/examiner/timetables/${timetableId}/finalize`, "POST", {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/examiner/timetables", timetableId, "students"] });
      toast({
        title: "Success",
        description: "Results submitted for verification. System administrators will review before publishing to schools.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to finalize results",
        variant: "destructive",
      });
    },
  });

  const isStudentAbsent = () => {
    // First check if there's an overall absence status in the result
    if (selectedStudent?.result?.isAbsent) {
      return true;
    }
    
    // Otherwise check if any individual section is marked as absent
    const marks = getCurrentStudentMarks();
    return Object.values(marks).some((mark: StudentMark) => mark.isAbsent);
  };

  // Check if all students are marked (either with scores or marked absent)
  const areAllStudentsMarked = () => {
    if (!students) return false;
    return students.every(student => student.result);
  };

  // Check if all students are finalized
  const areAllStudentsFinalized = () => {
    if (!students) return false;
    return students.every(student => student.result?.isFinalized);
  };

  // Early return for missing timetableId
  if (!timetableId) {
    return (
      <div className="container mx-auto p-6 space-y-6">
        <div className="text-center">
          <p className="text-red-600">No timetable ID provided</p>
          <Button onClick={() => window.history.back()}>Go Back</Button>
        </div>
      </div>
    );
  }

  // Add error handling for potential crashes
  if (studentsError) {
    console.error("Students query error:", studentsError);
    return (
      <div className="container mx-auto p-6 space-y-6">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <p className="text-red-600 mb-4">Error loading students: {studentsError.message}</p>
            <Button onClick={() => window.location.reload()}>Reload Page</Button>
          </div>
        </div>
      </div>
    );
  }

  if (studentsLoading) {
    return (
      <div className="container mx-auto p-6 space-y-6">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      </div>
    );
  }

  if (!students || students.length === 0) {
    return (
      <div className="container mx-auto p-6 space-y-6" data-testid="page-examiner-marking">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/examiner-dashboard">
              <Button variant="outline" size="sm">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Dashboard
              </Button>
            </Link>
            <h1 className="text-3xl font-bold">Student Marking</h1>
          </div>
        </div>
        <Card>
          <CardContent className="text-center py-12">
            <Users className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-muted-foreground">No students found for marking in this examination.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6" data-testid="page-examiner-marking">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/examiner-dashboard">
            <Button variant="outline" size="sm" data-testid="button-back">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Dashboard
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold" data-testid="text-page-title">Student Marking</h1>
            <p className="text-muted-foreground">
              Examination Assessment - {students.length} student{students.length !== 1 ? 's' : ''}
            </p>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          <Button
            onClick={handleSaveMarks}
            disabled={saveMarksMutation.isPending || !selectedStudent}
            data-testid="button-save-marks"
          >
            <Save className="h-4 w-4 mr-2" />
            {saveMarksMutation.isPending ? "Saving..." : "Save Marks"}
          </Button>
          
          {areAllStudentsFinalized() ? (
            <Badge className="bg-green-100 text-green-800 px-3 py-1" data-testid="badge-results-finalized">
              <CheckCircle2 className="h-4 w-4 mr-1" />
              Results Finalized
            </Badge>
          ) : areAllStudentsMarked() ? (
            <Button
              onClick={() => finalizeResultsMutation.mutate()}
              disabled={finalizeResultsMutation.isPending}
              className="bg-green-600 hover:bg-green-700"
              data-testid="button-finalize-results"
            >
              <Award className="h-4 w-4 mr-2" />
              {finalizeResultsMutation.isPending ? "Submitting..." : "Submit for Verification"}
            </Button>
          ) : (
            <Badge variant="outline" className="px-3 py-1" data-testid="badge-marking-in-progress">
              <AlertCircle className="h-4 w-4 mr-1" />
              Marking In Progress ({students.filter(s => s.result).length}/{students.length} complete)
            </Badge>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Student List */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              Students ({students.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {students.map((student, index) => (
                <Card
                  key={student.slotAssignmentId}
                  className={`cursor-pointer transition-colors ${
                    selectedStudentIndex === index
                      ? "ring-2 ring-primary bg-muted/50"
                      : "hover:bg-muted/30"
                  }`}
                  onClick={() => handleStudentSwitch(index)}
                  data-testid={`card-student-${student.slotAssignmentId}`}
                >
                  <CardContent className="p-3">
                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <h4 className="font-medium text-sm" data-testid={`text-student-name-${student.slotAssignmentId}`}>
                          {student.student.firstName} {student.student.lastName}
                        </h4>
                        {student.result?.isFinalized ? (
                          <CheckCircle2 className="h-4 w-4 text-green-600" />
                        ) : student.marks?.length ? (
                          <AlertCircle className="h-4 w-4 text-yellow-600" />
                        ) : null}
                      </div>
                      <p className="text-xs text-muted-foreground" data-testid={`text-student-id-${student.slotAssignmentId}`}>
                        ID: {student.student.studentId}
                      </p>
                      <p className="text-xs text-muted-foreground" data-testid={`text-qualification-${student.slotAssignmentId}`}>
                        {student.qualification.level} {student.qualification.genre}
                      </p>
                      <p className="text-xs text-muted-foreground" data-testid={`text-time-${student.slotAssignmentId}`}>
                        {format(new Date(`2000-01-01T${student.slot.startTime}`), "HH:mm")}
                      </p>
                      {/* Total Score and Grade Display */}
                      {student.result && (
                        <div className="mt-2 pt-2 border-t">
                          {student.result.isAbsent ? (
                            <p className="text-xs font-medium text-red-600">
                              Absent
                            </p>
                          ) : (
                            <>
                              <p className="text-xs font-medium text-primary">
                                Score: {student.result.totalMarks || 0}/{student.markscheme?.sections?.reduce((sum, section) => sum + section.targetScore, 0) || 0}
                              </p>
                              {student.result.finalGrade && (
                                <p className="text-xs font-medium text-green-600">
                                  Grade: {student.result.finalGrade}
                                </p>
                              )}
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Marking Interface */}
        <div className="lg:col-span-3 space-y-6">
          {selectedStudent && (
            <>
              {/* Student Info */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <User className="h-5 w-5" />
                      {selectedStudent.student.firstName} {selectedStudent.student.lastName}
                    </div>
                    <Badge variant="outline" data-testid="badge-student-qualification">
                      {selectedStudent.qualification.level} {selectedStudent.qualification.genre}
                    </Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                    <div>
                      <Label className="text-muted-foreground">Student ID</Label>
                      <p className="font-medium" data-testid="text-current-student-id">
                        {selectedStudent.student.studentId}
                      </p>
                    </div>
                    <div>
                      <Label className="text-muted-foreground">Exam Time</Label>
                      <p className="font-medium" data-testid="text-current-exam-time">
                        {format(new Date(`2000-01-01T${selectedStudent.slot.startTime}`), "HH:mm")}
                      </p>
                    </div>
                    <div>
                      <Label className="text-muted-foreground">Assessment Type</Label>
                      <p className="font-medium" data-testid="text-current-assessment-type">
                        {selectedStudent.qualification.assessmentType}
                      </p>
                    </div>
                    <div>
                      <Label className="text-muted-foreground">Status</Label>
                      <div className="flex items-center gap-2">
                        {selectedStudent.result?.isFinalized ? (
                          <Badge className="bg-green-100 text-green-800" data-testid="badge-status-finalized">
                            Finalized
                          </Badge>
                        ) : isStudentAbsent() ? (
                          <Badge className="bg-red-100 text-red-800" data-testid="badge-status-absent">
                            Absent
                          </Badge>
                        ) : (
                          <Badge className="bg-blue-100 text-blue-800" data-testid="badge-status-in-progress">
                            In Progress
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Absence Controls */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <AlertCircle className="h-5 w-5" />
                    Attendance
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center space-x-4">
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="mark-absent"
                        checked={isStudentAbsent()}
                        onCheckedChange={(checked) => handleMarkAsAbsent(!!checked)}
                        tabIndex={-1}
                        data-testid="checkbox-mark-absent"
                      />
                      <Label htmlFor="mark-absent">Mark student as absent</Label>
                    </div>
                    {isStudentAbsent() && (
                      <p className="text-sm text-muted-foreground">
                        All sections will be marked as absent automatically
                      </p>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Markscheme Sections */}
              {selectedStudent.markscheme ? (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <BookOpen className="h-5 w-5" />
                        {selectedStudent.markscheme.name}
                      </div>
                      <div className="text-sm font-normal">
                        Total: {getTotalMarks()} / {getMaxPossibleMarks()} marks
                      </div>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Assessment Section</TableHead>
                          <TableHead>Target Score</TableHead>
                          <TableHead>Marks Awarded</TableHead>
                          <TableHead>Absent</TableHead>
                          <TableHead>Comments</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {selectedStudent.markscheme.sections
                          .sort((a, b) => a.sortOrder - b.sortOrder)
                          .map((section) => {
                            const currentMark = getCurrentStudentMarks()[section.id];
                            const isExpanded = expandedSections.has(section.id);
                            const hasDescription = section.description && section.description.trim() !== '';
                            
                            return (
                              <React.Fragment key={section.id}>
                                <TableRow data-testid={`row-section-${section.id}`}>
                                  <TableCell className="font-medium" data-testid={`cell-section-name-${section.id}`}>
                                    <div className="flex items-center gap-2">
                                      <span>{section.name}</span>
                                      {hasDescription && (
                                        <button
                                          onClick={() => toggleSectionExpansion(section.id)}
                                          className="p-1 hover:bg-muted rounded-sm transition-colors focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-1"
                                          tabIndex={-1}
                                          data-testid={`button-toggle-section-${section.id}`}
                                          title="Show assessment guidelines"
                                        >
                                          <Info className="h-4 w-4 text-muted-foreground hover:text-primary" />
                                        </button>
                                      )}
                                    </div>
                                  </TableCell>
                                  <TableCell data-testid={`cell-target-score-${section.id}`}>
                                    {section.targetScore}
                                  </TableCell>
                                  <TableCell>
                                    <Input
                                      type="number"
                                      min="0"
                                      max={section.targetScore}
                                      value={currentMark?.marksAwarded || ""}
                                      onChange={(e) => updateMark(section.id, "marksAwarded", 
                                        e.target.value ? parseInt(e.target.value) : null
                                      )}
                                      onWheel={(e) => e.currentTarget.blur()} // Disable scroll to change value
                                      onKeyDown={(e) => {
                                        // Disable arrow key increment/decrement
                                        if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
                                          e.preventDefault();
                                        }
                                      }}
                                      disabled={currentMark?.isAbsent || isStudentAbsent()}
                                      className="w-20"
                                      placeholder={`0-${section.targetScore}`}
                                      data-testid={`input-marks-${section.id}`}
                                    />
                                  </TableCell>
                                  <TableCell>
                                    <Checkbox
                                      checked={currentMark?.isAbsent || isStudentAbsent()}
                                      onCheckedChange={(checked) => updateMark(section.id, "isAbsent", !!checked)}
                                      disabled={isStudentAbsent()}
                                      tabIndex={-1}
                                      data-testid={`checkbox-absent-${section.id}`}
                                    />
                                  </TableCell>
                                  <TableCell>
                                    <Textarea
                                      value={currentMark?.comments || ""}
                                      onChange={(e) => updateMark(section.id, "comments", e.target.value)}
                                      placeholder="Optional comments..."
                                      rows={2}
                                      className="min-w-[200px]"
                                      tabIndex={-1}
                                      data-testid={`textarea-comments-${section.id}`}
                                    />
                                  </TableCell>
                                </TableRow>
                                {isExpanded && hasDescription && (
                                  <TableRow data-testid={`row-description-${section.id}`}>
                                    <TableCell colSpan={5} className="bg-muted/30 border-t-0 pt-2 pb-4">
                                      <div className="text-sm text-muted-foreground ml-6">
                                        <div className="font-medium text-foreground mb-1">Assessment Guidelines:</div>
                                        <div className="whitespace-pre-wrap">{section.description}</div>
                                      </div>
                                    </TableCell>
                                  </TableRow>
                                )}
                              </React.Fragment>
                            );
                          })}
                      </TableBody>
                    </Table>
                  </CardContent>
                  
                  {/* Save and Score Section */}
                  <CardContent className="border-t bg-muted/30 pt-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className="text-sm">
                          <Label className="text-muted-foreground">Current Score</Label>
                          <p className="text-lg font-semibold" data-testid="text-current-score">
                            {getCurrentStudentTotalScore()} / {getMaxPossibleMarks()} marks
                          </p>
                        </div>
                        {selectedStudent && unsavedChanges.has(selectedStudent.slotAssignmentId) && (
                          <Badge variant="outline" className="text-amber-600 border-amber-300" data-testid="badge-unsaved-changes">
                            Unsaved Changes
                          </Badge>
                        )}
                      </div>
                      
                      <Button
                        onClick={handleSaveMarks}
                        disabled={saveMarksMutation.isPending || !selectedStudent || !unsavedChanges.has(selectedStudent.slotAssignmentId)}
                        className="min-w-[120px]"
                        data-testid="button-save-student-marks"
                      >
                        <Save className="h-4 w-4 mr-2" />
                        {saveMarksMutation.isPending ? "Saving..." : "Save Marks"}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ) : (
                <Card>
                  <CardContent className="text-center py-12">
                    <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                    <p className="text-muted-foreground">
                      No markscheme available for this qualification
                    </p>
                  </CardContent>
                </Card>
              )}
            </>
          )}
        </div>
      </div>

      {/* Save Prompt Dialog */}
      <Dialog open={showSavePrompt} onOpenChange={setShowSavePrompt}>
        <DialogContent data-testid="dialog-save-prompt">
          <DialogHeader>
            <DialogTitle>Unsaved Changes</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-muted-foreground">
              You have unsaved changes for this student. Would you like to save them before switching to another student?
            </p>
            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                onClick={handleSwitchWithoutSaving}
                data-testid="button-switch-without-saving"
              >
                Don't Save
              </Button>
              <Button
                onClick={handleSaveAndSwitch}
                disabled={saveMarksMutation.isPending}
                data-testid="button-save-and-switch"
              >
                <Save className="h-4 w-4 mr-2" />
                {saveMarksMutation.isPending ? "Saving..." : "Save & Continue"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}