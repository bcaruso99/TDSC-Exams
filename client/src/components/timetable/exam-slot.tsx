import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Settings, X, Plus } from "lucide-react";
import { DroppableExamSlot } from "@/components/ui/drag-and-drop";
import { isUnauthorizedError } from "@/lib/authUtils";

interface ExamSlotProps {
  slot: any;
  timetableId: string;
  qualifications: any[];
}

export default function ExamSlot({ slot, timetableId, qualifications }: ExamSlotProps) {
  const { toast } = useToast();
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  const removeAssignmentMutation = useMutation({
    mutationFn: async ({ slotId, studentId }: { slotId: string; studentId: string }) => {
      await apiRequest(`/api/slots/${slotId}/assignments/${studentId}`, "DELETE");
    },
    onSuccess: () => {
      // Use Promise.all to invalidate queries simultaneously
      Promise.all([
        queryClient.invalidateQueries({ queryKey: ["/api/timetables", timetableId] }),
        queryClient.invalidateQueries({ queryKey: ["/api/timetables", timetableId, "unassigned-students"] })
      ]);
      toast({
        title: "Success",
        description: "Student removed from slot",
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
        description: "Failed to remove student",
        variant: "destructive",
      });
    },
  });

  const reorderMutation = useMutation({
    mutationFn: async (studentSequences: { studentId: string; sequenceOrder: number }[]) => {
      const res = await apiRequest(`/api/slots/${slot.id}/reorder`, "PATCH", {
        studentSequences,
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/timetables", timetableId] });
      toast({
        title: "Success",
        description: "Students reordered successfully",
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
        description: "Failed to reorder students",
        variant: "destructive",
      });
    },
  });

  const addAssignmentMutation = useMutation({
    mutationFn: async ({ studentId, qualificationId, sequenceOrder }: { studentId: string; qualificationId: string; sequenceOrder?: number }) => {
      const payload: any = {
        studentId,
        qualificationId,
      };
      
      // Only include sequenceOrder if provided
      if (sequenceOrder !== undefined) {
        payload.sequenceOrder = sequenceOrder;
      }
      
      const res = await apiRequest(`/api/slots/${slot.id}/assignments`, "POST", payload);
      return res.json();
    },
    onSuccess: () => {
      // Use Promise.all to invalidate queries simultaneously
      Promise.all([
        queryClient.invalidateQueries({ queryKey: ["/api/timetables", timetableId] }),
        queryClient.invalidateQueries({ queryKey: ["/api/timetables", timetableId, "unassigned-students"] })
      ]);
      toast({
        title: "Success",
        description: "Student assigned to slot",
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
      
      const errorMessage = error.message || "Failed to assign student";
      if (errorMessage.includes("already assigned")) {
        toast({
          title: "Error",
          description: "Student is already assigned to this slot",
          variant: "destructive",
        });
      } else {
        toast({
          title: "Error",
          description: errorMessage,
          variant: "destructive",
        });
      }
    },
  });

  const assignments = slot.assignments || [];
  const currentCount = assignments.length;
  const qualification = qualifications.find(q => q.id === slot.qualificationId);
  const maxStudents = qualification?.maxStudents || 4;
  

  
  const isNearlyFull = currentCount >= maxStudents * 0.8;
  const isFull = currentCount >= maxStudents;

  const getSlotStatusClass = () => {
    if (isFull) return "slot-overflow border-red-200 bg-red-50";
    if (isNearlyFull) return "slot-full border-orange-200 bg-orange-50";
    return "border-blue-200 bg-blue-50";
  };

  const getCapacityClass = () => {
    if (isFull) return "text-red-700";
    if (isNearlyFull) return "text-orange-700";
    return "text-green-600";
  };

  const getLevelBadgeClass = (level: string) => {
    const lowerLevel = level.toLowerCase();
    if (lowerLevel.includes("1")) return "level-grade-1";
    if (lowerLevel.includes("2")) return "level-grade-2";
    if (lowerLevel.includes("3")) return "level-grade-3";
    if (lowerLevel.includes("4")) return "level-grade-4";
    if (lowerLevel.includes("5")) return "level-grade-5";
    return "bg-gray-100 text-gray-800";
  };

  const handleStudentDrop = (studentData: any) => {
    // Check if student is already assigned to this slot
    const isAlreadyAssigned = assignments.some((assignment: any) => assignment.studentId === studentData.id);
    if (isAlreadyAssigned) {
      toast({
        title: "Error",
        description: "Student is already assigned to this slot",
        variant: "destructive",
      });
      return;
    }

    // Assign student to the slot with the slot's qualification
    addAssignmentMutation.mutate({
      studentId: studentData.id,
      qualificationId: slot.qualificationId,
    });
  };

  return (
    <DroppableExamSlot onDrop={handleStudentDrop} disabled={isFull}>
      <div className={`exam-slot border-2 border-dashed rounded-lg p-4 min-h-32 transition-all ${getSlotStatusClass()}`} data-testid={`exam-slot-${slot.id}`} style={{ position: 'relative' }}>
        <div className="flex items-center justify-between mb-3">
          <div>
            <h4 className="font-medium text-gray-900">
              {qualification ? `${qualification.level} ${qualification.genre} Examination` : "Exam Slot"}
            </h4>
            <div className="text-sm text-gray-600 mt-1">
              <span className="mr-4">
                Duration: <span className="font-medium">{slot.duration} min</span>
                <span className="text-xs text-gray-500 ml-1">
                  {currentCount > 0 ? (
                    (() => {
                      const breakpoint = qualification?.studentQuantityBreakpoint || 3;
                      const maxDuration = qualification?.maxDuration || 30;
                      if (currentCount <= breakpoint) {
                        return `(${slot.baseDuration} base, ≤ ${breakpoint} students)`;
                      } else {
                        return `(${maxDuration} max, > ${breakpoint} students)`;
                      }
                    })()
                  ) : '(0 students)'}
                </span>
              </span>
              <span className="mr-4">
                Capacity: <span className={`font-medium ${getCapacityClass()}`}>
                  {currentCount}/{maxStudents}
                </span>
              </span>
              {qualification && assignments.length > 0 && (
                <span className="text-green-700 font-medium">
                  Fees: {new Intl.NumberFormat("en-GB", {
                    style: "currency",
                    currency: "GBP",
                  }).format((qualification.examFee * assignments.length) / 100)}
                </span>
              )}
            </div>
          </div>
          <button 
            className="text-gray-400 hover:text-gray-600 transition-colors"
            data-testid={`button-slot-settings-${slot.id}`}
          >
            <Settings className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-2">
          {assignments
            .sort((a: any, b: any) => (a.sequenceOrder || 0) - (b.sequenceOrder || 0))
            .map((assignment: any, index: number) => (
            <div 
              key={assignment.id} 
              className={`bg-white border rounded p-2 flex items-center justify-between cursor-move hover:shadow-md transition-all ${
                dragOverIndex === index 
                  ? 'border-blue-500 border-2 bg-blue-50 shadow-md' 
                  : 'border-gray-200'
              }`}
              data-testid={`assignment-${assignment.id}`}
              draggable
              onDragStart={(e) => {
                const reorderData = {
                  type: 'reorder',
                  slotId: slot.id,
                  studentId: assignment.studentId,
                  currentIndex: index
                };
                e.dataTransfer.setData('text/plain', JSON.stringify(reorderData));
                e.dataTransfer.setData('application/reorder', JSON.stringify(reorderData));
                e.dataTransfer.effectAllowed = 'move';
              }}
              onDragOver={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setDragOverIndex(index);
              }}
              onDragLeave={(e) => {
                e.stopPropagation();
                setDragOverIndex(null);
              }}
              onDrop={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setDragOverIndex(null);
                try {
                  // Try to get reorder data first
                  let data;
                  const reorderDataStr = e.dataTransfer.getData('application/reorder');
                  if (reorderDataStr) {
                    data = JSON.parse(reorderDataStr);
                  } else {
                    data = JSON.parse(e.dataTransfer.getData('text/plain'));
                  }
                  
                  if (data.type === 'reorder' && data.slotId === slot.id) {
                    // Reordering within same slot
                    const fromIndex = data.currentIndex;
                    const toIndex = index;
                    
                    if (fromIndex !== toIndex) {
                      const reorderedAssignments = [...assignments.sort((a: any, b: any) => (a.sequenceOrder || 0) - (b.sequenceOrder || 0))];
                      const [moved] = reorderedAssignments.splice(fromIndex, 1);
                      reorderedAssignments.splice(toIndex, 0, moved);
                      
                      const studentSequences = reorderedAssignments.map((a: any, idx: number) => ({
                        studentId: a.studentId,
                        sequenceOrder: idx + 1
                      }));
                      
                      reorderMutation.mutate(studentSequences);
                    }
                  } else if (data.type === 'student' && data.data) {
                    // Adding new student at specific position
                    // Check if student is already assigned to this slot
                    const isAlreadyAssigned = assignments.some((assignment: any) => assignment.studentId === data.data.id);
                    if (isAlreadyAssigned) {
                      toast({
                        title: "Error",
                        description: "Student is already assigned to this slot",
                        variant: "destructive",
                      });
                      return;
                    }

                    // Check if slot is full
                    if (isFull) {
                      toast({
                        title: "Error", 
                        description: "Slot is at maximum capacity",
                        variant: "destructive",
                      });
                      return;
                    }

                    // Add student at the specific position
                    const insertPosition = index; // Insert before this student
                    addAssignmentMutation.mutate({
                      studentId: data.data.id,
                      qualificationId: slot.qualificationId,
                      sequenceOrder: insertPosition + 1, // Position in sequence (1-based)
                    });
                  }
                } catch (error) {
                  console.error('Error handling drop:', error);
                }
              }}
            >
              <div className="flex items-center space-x-2 flex-1">
                <div className="text-xs text-gray-400 font-mono w-6">
                  {assignment.sequenceOrder || index + 1}
                </div>
                <div className="flex-1">
                  <div className="font-medium text-sm">
                    {assignment.student.firstName} {assignment.student.lastName}
                  </div>
                  <div className="text-xs text-gray-500 font-mono">
                    {assignment.student.studentId}
                  </div>
                </div>
                <Badge className={`text-xs ${getLevelBadgeClass(assignment.qualification.level)}`}>
                  {assignment.qualification.level}
                </Badge>
              </div>
              <button
                className="text-gray-400 hover:text-red-600 text-xs transition-colors"
                onClick={() => removeAssignmentMutation.mutate({
                  slotId: slot.id,
                  studentId: assignment.studentId,
                })}
                disabled={removeAssignmentMutation.isPending}
                data-testid={`button-remove-${assignment.id}`}
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          ))}
        </div>

        {assignments.length === 0 ? (
          <div className="text-center text-gray-500 text-sm py-8">
            <Plus className="h-8 w-8 mb-2 text-gray-300 mx-auto" />
            <div>Drag students here to assign to this exam slot</div>
          </div>
        ) : (
          <div className="mt-3 text-xs text-gray-500 text-center">
            Drop students here or{" "}
            <button className="text-primary-700 hover:text-primary-800 font-medium">
              add manually
            </button>
          </div>
        )}
      </div>
    </DroppableExamSlot>
  );
}
