import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Search, GripVertical } from "lucide-react";
import { DraggableStudent } from "@/components/ui/drag-and-drop";

interface Student {
  id: string;
  studentId: string;
  firstName: string;
  lastName: string;
  assignmentCount: number;
  qualifications: Array<{
    id: string;
    level: string;
    genre: string;
  }>;
}

interface StudentListProps {
  students: Student[];
  isLoading: boolean;
  timetableId: string;
}

export default function StudentList({ students, isLoading, timetableId }: StudentListProps) {
  const [searchTerm, setSearchTerm] = useState("");

  const filteredStudents = students.filter(student =>
    `${student.firstName} ${student.lastName} ${student.studentId}`.toLowerCase().includes(searchTerm.toLowerCase())
  );



  return (
    <Card>
      <CardHeader className="pb-4">
        <CardTitle className="text-lg">Students</CardTitle>
        <div className="relative">
          <Input
            type="text"
            placeholder="Search students..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
            data-testid="input-search-students"
          />
          <Search className="h-4 w-4 absolute left-3 top-3 text-gray-400" />
        </div>
      </CardHeader>
      
      <CardContent className="p-4 max-h-[calc(100vh-12rem)] overflow-y-auto">
        {isLoading ? (
          <div className="space-y-3">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="animate-pulse bg-gray-200 rounded-lg h-20"></div>
            ))}
          </div>
        ) : filteredStudents.length > 0 ? (
          <div className="space-y-3">
            {filteredStudents.map(student => (
              <DraggableStudent
                key={student.id}
                student={student}
                data-testid={`student-card-${student.id}`}
              >
                <div className="student-card bg-gray-50 border border-gray-200 rounded-lg p-3 cursor-move hover:bg-gray-100 transition-colors">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="font-medium text-sm text-gray-900">
                            {student.firstName} {student.lastName}
                          </div>
                          <div className="text-xs text-gray-500 font-mono">
                            {student.studentId}
                          </div>
                        </div>
                        {student.assignmentCount > 0 && (
                          <Badge 
                            variant="secondary" 
                            className="ml-2 text-xs bg-blue-100 text-blue-800 border-blue-200"
                            data-testid={`assignment-count-${student.id}`}
                          >
                            {student.assignmentCount} entr{student.assignmentCount !== 1 ? 'ies' : 'y'}
                          </Badge>
                        )}
                      </div>

                    </div>
                    <GripVertical className="h-4 w-4 text-gray-400 ml-2" />
                  </div>
                </div>
              </DraggableStudent>
            ))}
          </div>
        ) : (
          <div className="text-center py-8 text-gray-500">
            <p className="text-sm">
              {searchTerm ? "No students match your search" : "No students available"}
            </p>
          </div>
        )}
      </CardContent>
      
      <div className="p-4 border-t border-gray-200 bg-gray-50">
        <div className="text-sm text-gray-600">
          <span className="font-medium" data-testid="text-student-count">
            {filteredStudents.length}
          </span> students {searchTerm ? "found" : "available"}
        </div>
      </div>
    </Card>
  );
}
