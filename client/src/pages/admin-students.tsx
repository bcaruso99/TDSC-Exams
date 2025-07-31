import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ArrowLeft, Search, Eye, Users, GraduationCap, Calendar } from "lucide-react";

interface Student {
  id: string;
  studentId: string;
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  email?: string;
  phone?: string;
  isActive: boolean;
  schoolName: string;
  schoolId: string;
  qualifications?: Array<{
    level: string;
    genre: string;
  }>;
  examHistory?: Array<{
    id: string;
    qualificationLevel: string;
    qualificationGenre: string;
    examDate: string;
    timetableName: string;
    totalMarks?: number;
    finalGrade?: string;
    isAbsent?: boolean;
    resultStatus?: string;
    status: string;
  }>;
}

interface School {
  id: string;
  name: string;
  email: string;
  phone?: string;
  address?: string;
  isActive: boolean;
}

export default function AdminStudents() {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedSchool, setSelectedSchool] = useState<string>("all");
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);

  // Fetch all students for admin
  const { data: students = [], isLoading: studentsLoading } = useQuery({
    queryKey: ["/api/admin/students"],
  });

  // Fetch schools for filtering
  const { data: schools = [], isLoading: schoolsLoading } = useQuery({
    queryKey: ["/api/admin/schools"],
  });

  // Filter students based on search and school selection
  const filteredStudents = (students as Student[]).filter((student: Student) => {
    const matchesSearch = 
      student.firstName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      student.lastName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      student.studentId.toLowerCase().includes(searchTerm.toLowerCase()) ||
      student.schoolName.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesSchool = selectedSchool === "all" || student.schoolId === selectedSchool;
    
    return matchesSearch && matchesSchool;
  });

  // Group students by school for display
  const studentsBySchool = filteredStudents.reduce((groups: Record<string, Student[]>, student: Student) => {
    const schoolName = student.schoolName;
    if (!groups[schoolName]) {
      groups[schoolName] = [];
    }
    groups[schoolName].push(student);
    return groups;
  }, {});

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-GB');
  };

  const getResultStatusBadge = (status?: string) => {
    switch (status) {
      case 'verified':
        return <Badge className="bg-green-100 text-green-800">Verified</Badge>;
      case 'submitted':
        return <Badge className="bg-yellow-100 text-yellow-800">Pending</Badge>;
      case 'draft':
        return <Badge className="bg-gray-100 text-gray-800">Draft</Badge>;
      default:
        return <Badge variant="secondary">No Results</Badge>;
    }
  };

  if (studentsLoading || schoolsLoading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
            <p>Loading students...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6" data-testid="page-admin-students">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/admin-dashboard">
            <Button variant="outline" size="sm" data-testid="button-back">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Dashboard
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold" data-testid="text-page-title">All Students</h1>
            <p className="text-muted-foreground">
              System-wide student management - {filteredStudents.length} student{filteredStudents.length !== 1 ? 's' : ''} found
            </p>
          </div>
        </div>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Search className="h-5 w-5" />
            Search & Filter
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-4">
            <div className="flex-1">
              <Input
                placeholder="Search by name, student ID, or school..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                data-testid="input-search"
              />
            </div>
            <Select value={selectedSchool} onValueChange={setSelectedSchool}>
              <SelectTrigger className="w-64" data-testid="select-school">
                <SelectValue placeholder="Filter by school" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Schools</SelectItem>
                {(schools as School[]).map((school: School) => (
                  <SelectItem key={school.id} value={school.id}>
                    {school.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Students grouped by school */}
      <div className="space-y-6">
        {Object.keys(studentsBySchool).length === 0 ? (
          <Card>
            <CardContent className="text-center py-8">
              <Users className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-lg font-medium">No students found</p>
              <p className="text-muted-foreground">Try adjusting your search or filters</p>
            </CardContent>
          </Card>
        ) : (
          Object.entries(studentsBySchool).map(([schoolName, schoolStudents]) => (
            <Card key={schoolName}>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <GraduationCap className="h-5 w-5" />
                    {schoolName}
                  </div>
                  <Badge variant="secondary">
                    {(schoolStudents as Student[]).length} student{(schoolStudents as Student[]).length !== 1 ? 's' : ''}
                  </Badge>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Student ID</TableHead>
                      <TableHead>Name</TableHead>
                      <TableHead>Date of Birth</TableHead>
                      <TableHead>Contact</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {(schoolStudents as Student[]).map((student: Student) => (
                      <TableRow key={student.id}>
                        <TableCell className="font-mono text-sm" data-testid={`text-student-id-${student.id}`}>
                          {student.studentId}
                        </TableCell>
                        <TableCell data-testid={`text-student-name-${student.id}`}>
                          {student.firstName} {student.lastName}
                        </TableCell>
                        <TableCell>{formatDate(student.dateOfBirth)}</TableCell>
                        <TableCell>
                          <div className="text-sm">
                            {student.email && <div>{student.email}</div>}
                            {student.phone && <div>{student.phone}</div>}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant={student.isActive ? "default" : "secondary"}>
                            {student.isActive ? "Active" : "Inactive"}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Dialog>
                            <DialogTrigger asChild>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setSelectedStudent(student)}
                                data-testid={`button-view-student-${student.id}`}
                              >
                                <Eye className="h-4 w-4 mr-2" />
                                View Details
                              </Button>
                            </DialogTrigger>
                            <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
                              <DialogHeader>
                                <DialogTitle>
                                  Student Details - {student.firstName} {student.lastName}
                                </DialogTitle>
                              </DialogHeader>
                              
                              {selectedStudent && (
                                <div className="space-y-6">
                                  {/* Basic Information */}
                                  <Card>
                                    <CardHeader>
                                      <CardTitle className="text-lg">Basic Information</CardTitle>
                                    </CardHeader>
                                    <CardContent className="grid grid-cols-2 gap-4">
                                      <div>
                                        <label className="text-sm font-medium text-muted-foreground">Student ID</label>
                                        <p className="font-mono">{selectedStudent.studentId}</p>
                                      </div>
                                      <div>
                                        <label className="text-sm font-medium text-muted-foreground">School</label>
                                        <p>{selectedStudent.schoolName}</p>
                                      </div>
                                      <div>
                                        <label className="text-sm font-medium text-muted-foreground">Date of Birth</label>
                                        <p>{formatDate(selectedStudent.dateOfBirth)}</p>
                                      </div>
                                      <div>
                                        <label className="text-sm font-medium text-muted-foreground">Status</label>
                                        <div className="mt-1">
                                          <Badge variant={selectedStudent.isActive ? "default" : "secondary"}>
                                            {selectedStudent.isActive ? "Active" : "Inactive"}
                                          </Badge>
                                        </div>
                                      </div>
                                      {selectedStudent.email && (
                                        <div>
                                          <label className="text-sm font-medium text-muted-foreground">Email</label>
                                          <p>{selectedStudent.email}</p>
                                        </div>
                                      )}
                                      {selectedStudent.phone && (
                                        <div>
                                          <label className="text-sm font-medium text-muted-foreground">Phone</label>
                                          <p>{selectedStudent.phone}</p>
                                        </div>
                                      )}
                                    </CardContent>
                                  </Card>

                                  {/* Qualifications */}
                                  {selectedStudent.qualifications && selectedStudent.qualifications.length > 0 && (
                                    <Card>
                                      <CardHeader>
                                        <CardTitle className="text-lg">Registered Qualifications</CardTitle>
                                      </CardHeader>
                                      <CardContent>
                                        <div className="grid grid-cols-2 gap-2">
                                          {selectedStudent.qualifications.map((qual, index) => (
                                            <Badge key={index} variant="outline">
                                              {qual.level} {qual.genre}
                                            </Badge>
                                          ))}
                                        </div>
                                      </CardContent>
                                    </Card>
                                  )}

                                  {/* Exam History */}
                                  {selectedStudent.examHistory && selectedStudent.examHistory.length > 0 && (
                                    <Card>
                                      <CardHeader>
                                        <CardTitle className="text-lg flex items-center gap-2">
                                          <Calendar className="h-5 w-5" />
                                          Examination History
                                        </CardTitle>
                                      </CardHeader>
                                      <CardContent>
                                        <Table>
                                          <TableHeader>
                                            <TableRow>
                                              <TableHead>Date</TableHead>
                                              <TableHead>Qualification</TableHead>
                                              <TableHead>Timetable</TableHead>
                                              <TableHead>Results</TableHead>
                                              <TableHead>Status</TableHead>
                                            </TableRow>
                                          </TableHeader>
                                          <TableBody>
                                            {selectedStudent.examHistory.map((exam) => (
                                              <TableRow key={exam.id}>
                                                <TableCell>{formatDate(exam.examDate)}</TableCell>
                                                <TableCell>
                                                  {exam.qualificationLevel} {exam.qualificationGenre}
                                                </TableCell>
                                                <TableCell>{exam.timetableName}</TableCell>
                                                <TableCell>
                                                  {exam.totalMarks !== null && exam.finalGrade ? (
                                                    <div>
                                                      <div className="font-medium">{exam.finalGrade}</div>
                                                      <div className="text-sm text-muted-foreground">
                                                        {exam.totalMarks} marks
                                                      </div>
                                                    </div>
                                                  ) : exam.isAbsent ? (
                                                    <Badge variant="secondary">Absent</Badge>
                                                  ) : (
                                                    <span className="text-muted-foreground">No results</span>
                                                  )}
                                                </TableCell>
                                                <TableCell>
                                                  {getResultStatusBadge(exam.resultStatus)}
                                                </TableCell>
                                              </TableRow>
                                            ))}
                                          </TableBody>
                                        </Table>
                                      </CardContent>
                                    </Card>
                                  )}
                                </div>
                              )}
                            </DialogContent>
                          </Dialog>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}