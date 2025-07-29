import { useState, useEffect } from "react";
import { useRoute, Link } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Calendar, Save, Send, Coffee, Utensils, Clock, Plus, ChevronDown, ChevronRight, Download, Eye } from "lucide-react";
import StudentList from "@/components/timetable/student-list";
import TimetableGrid from "@/components/timetable/timetable-grid";
import AddSlotModal from "@/components/timetable/add-slot-modal";
import { SortableSlot } from "@/components/ui/sortable-slot";
import { isUnauthorizedError } from "@/lib/authUtils";
import type { Timetable, Student, Qualification, TimeSlot, SlotAssignment } from "@shared/schema";

type StudentWithQualifications = Student & { qualifications: { level: string; genre: string }[] };
type TimeSlotWithAssignments = TimeSlot & {
  assignments: (SlotAssignment & { student: Student; qualification: Qualification })[];
};
type TimetableWithSlots = Timetable & { timeSlots: TimeSlotWithAssignments[] };

export default function TimetableBuilder() {
  const [, params] = useRoute("/timetables/:id/builder");
  const [isAddSlotModalOpen, setIsAddSlotModalOpen] = useState(false);
  const [timetableName, setTimetableName] = useState("");
  const [selectedDay, setSelectedDay] = useState(1);
  const [expandedDays, setExpandedDays] = useState<Set<number>>(new Set([1]));
  const [draggedSlotIndex, setDraggedSlotIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const { toast } = useToast();

  const timetableId = params?.id;

  const { data: timetableData, isLoading: timetableLoading } = useQuery<TimetableWithSlots>({
    queryKey: ["/api/timetables", timetableId],
    enabled: !!timetableId,
    retry: false,
  });

  const { data: allStudents = [], isLoading: studentsLoading } = useQuery<StudentWithQualifications[]>({
    queryKey: ["/api/timetables", timetableId, "unassigned-students"],
    enabled: !!timetableId,
    retry: false,
  });

  const { data: qualifications = [] } = useQuery<Qualification[]>({
    queryKey: ["/api/qualifications"],
    retry: false,
  });

  // Fetch default durations from system settings
  const { data: defaultDurations = { breakDuration: 15, lunchDuration: 60 } } = useQuery({
    queryKey: ["/api/settings/default-durations"],
    retry: false,
  });

  useEffect(() => {
    if (timetableData?.name) {
      setTimetableName(timetableData.name);
    }
  }, [timetableData]);

  const updateTimetableMutation = useMutation({
    mutationFn: async (data: { name?: string; status?: string }) => {
      const res = await apiRequest("PUT", `/api/timetables/${timetableId}`, data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/timetables", timetableId] });
      queryClient.invalidateQueries({ queryKey: ["/api/timetables"] });
      toast({
        title: "Success",
        description: "Timetable updated successfully",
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
        description: "Failed to update timetable",
        variant: "destructive",
      });
    },
  });

  const addBreakMutation = useMutation({
    mutationFn: async () => {
      const nextSortOrder = (timetableData?.timeSlots?.length || 0) + 1;
      const res = await apiRequest("POST", `/api/timetables/${timetableId}/slots`, {
        type: "break",
        startTime: "10:00",
        duration: 15,
        title: "Break",
        sortOrder: nextSortOrder,
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/timetables", timetableId] });
      toast({
        title: "Success",
        description: "Break added successfully",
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
        description: "Failed to add break",
        variant: "destructive",
      });
    },
  });

  const addLunchMutation = useMutation({
    mutationFn: async () => {
      const nextSortOrder = (timetableData?.timeSlots?.length || 0) + 1;
      const res = await apiRequest("POST", `/api/timetables/${timetableId}/slots`, {
        type: "lunch",
        startTime: "12:00",
        duration: 60,
        title: "Lunch Break",
        sortOrder: nextSortOrder,
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/timetables", timetableId] });
      toast({
        title: "Success",
        description: "Lunch break added successfully",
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
        description: "Failed to add lunch break",
        variant: "destructive",
      });
    },
  });

  const reorderSlotsMutation = useMutation({
    mutationFn: async (slotOrders: { slotId: string; sortOrder: number }[]) => {
      const res = await apiRequest("PATCH", `/api/timetables/${timetableId}/reorder-slots`, {
        slotOrders,
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/timetables", timetableId] });
      toast({
        title: "Success",
        description: "Slots reordered successfully",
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
        description: "Failed to reorder slots",
        variant: "destructive",
      });
    },
  });

  const toggleDayExpansion = (dayNumber: number) => {
    const newExpandedDays = new Set(expandedDays);
    if (newExpandedDays.has(dayNumber)) {
      newExpandedDays.delete(dayNumber);
    } else {
      newExpandedDays.add(dayNumber);
    }
    setExpandedDays(newExpandedDays);
  };

  const createBreakLunchMutation = useMutation({
    mutationFn: async (data: { type: string; title: string; duration: number; dayNumber: number; insertIndex: number }) => {
      const res = await apiRequest("POST", `/api/timetables/${timetableId}/slots`, {
        type: data.type,
        title: data.title,
        duration: data.duration,
        dayNumber: data.dayNumber,
        sortOrder: data.insertIndex + 1,
        startTime: "09:00", // Will be recalculated by backend
        baseDuration: data.duration, // Set base duration to match the slot duration
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/timetables", timetableId] });
      toast({
        title: "Success",
        description: "Break/lunch added successfully",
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
        description: "Failed to add break/lunch",
        variant: "destructive",
      });
    },
  });

  const deleteSlotMutation = useMutation({
    mutationFn: async (slotId: string) => {
      const res = await apiRequest("DELETE", `/api/slots/${slotId}`);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/timetables", timetableId] });
      toast({
        title: "Success",
        description: "Slot deleted successfully",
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
        description: "Failed to delete slot",
        variant: "destructive",
      });
    },
  });

  const handleSaveDraft = () => {
    updateTimetableMutation.mutate({ 
      name: timetableName,
      status: "draft"
    });
  };

  const handleSubmitForApproval = () => {
    updateTimetableMutation.mutate({ 
      name: timetableName,
      status: "pending_approval"
    });
  };

  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case "draft": return "bg-yellow-50 text-yellow-700 border-yellow-200";
      case "pending_approval": return "bg-blue-50 text-blue-700 border-blue-200";
      case "approved": return "bg-green-50 text-green-700 border-green-200";
      case "rejected": return "bg-red-50 text-red-700 border-red-200";
      default: return "bg-gray-50 text-gray-700 border-gray-200";
    }
  };

  if (timetableLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!timetableData) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Card>
          <CardContent className="text-center py-12">
            <h3 className="text-xl font-semibold text-gray-900 mb-2">Timetable not found</h3>
            <p className="text-gray-600">The requested timetable could not be found.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-7xl">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2" data-testid="text-builder-title">
          Timetable Builder
        </h1>
        <p className="text-gray-600">
          Create and manage examination timetables for your dance qualifications
        </p>
      </div>

      {/* Timetable Controls - Non-sticky header */}
      <Card className="mb-6">
        <CardContent className="p-6">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
            <div className="flex items-center space-x-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Timetable Name
                </label>
                <Input
                  value={timetableName}
                  onChange={(e) => setTimetableName(e.target.value)}
                  placeholder="Summer 2024 Examinations"
                  className="w-64"
                  data-testid="input-timetable-name"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Date
                </label>
                <div className="text-sm text-gray-900 py-2">
                  {timetableData?.date ? new Date(timetableData.date).toLocaleDateString() : ""}
                </div>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <Button
                variant="outline"
                onClick={handleSaveDraft}
                disabled={updateTimetableMutation.isPending || timetableData?.status !== "draft"}
                data-testid="button-save-draft"
              >
                <Save className="h-4 w-4 mr-2" />
                Save Draft
              </Button>
              <Button
                onClick={handleSubmitForApproval}
                disabled={updateTimetableMutation.isPending || timetableData?.status !== "draft"}
                data-testid="button-submit-approval"
              >
                <Send className="h-4 w-4 mr-2" />
                Submit for Approval
              </Button>
            </div>
          </div>

          <div className="text-sm text-gray-600 flex gap-6">
            <div>
              Total Duration:{" "}
              <span className="font-medium" data-testid="text-total-duration">
                {Math.floor((timetableData?.totalDuration || 0) / 60)}h {(timetableData?.totalDuration || 0) % 60}m
              </span>
            </div>
            {(timetableData?.totalFees || 0) > 0 && (
              <div>
                Total Fees:{" "}
                <span className="font-medium text-green-700" data-testid="text-total-fees">
                  {new Intl.NumberFormat("en-GB", {
                    style: "currency",
                    currency: "GBP",
                  }).format((timetableData?.totalFees || 0) / 100)}
                </span>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Sticky Controls Bar */}
      <div className="sticky top-0 z-30 bg-white border-b border-gray-200 shadow-md mb-6 sticky-controls">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center space-x-4">
            <div className="flex space-x-2">
              <div
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.setData("application/json", JSON.stringify({
                    type: "break",
                    title: "Coffee Break",
                    duration: defaultDurations.breakDuration
                  }));
                }}
                className="flex items-center px-3 py-2 bg-orange-50 text-orange-700 border border-orange-200 rounded-md cursor-move hover:bg-orange-100 transition-colors"
                data-testid="draggable-break"
              >
                <Coffee className="h-4 w-4 mr-2" />
                Break ({defaultDurations.breakDuration} min)
              </div>
              
              <div
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.setData("application/json", JSON.stringify({
                    type: "lunch",
                    title: "Lunch Break", 
                    duration: defaultDurations.lunchDuration
                  }));
                }}
                className="flex items-center px-3 py-2 bg-purple-50 text-purple-700 border border-purple-200 rounded-md cursor-move hover:bg-purple-100 transition-colors"
                data-testid="draggable-lunch"
              >
                <Utensils className="h-4 w-4 mr-2" />
                Lunch ({defaultDurations.lunchDuration} min)
              </div>
            </div>

            <Button
              variant="outline"
              onClick={() => setIsAddSlotModalOpen(true)}
              className="bg-primary-50 text-primary-700 border-primary-200 hover:bg-primary-100"
              data-testid="button-add-exam-slot"
            >
              <Clock className="h-4 w-4 mr-2" />
              Add Exam Slot
            </Button>
            
            <div className="flex items-center space-x-2 ml-auto">
              <Link href={`/timetables/${timetableId}/preview`}>
                <Button variant="outline" size="sm" data-testid="button-preview-timetable">
                  <Eye className="h-4 w-4 mr-2" />
                  Preview
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Student List - Sticky */}
        <div className="lg:col-span-1">
          <div className="sticky top-24">
            <StudentList
              students={allStudents}
              isLoading={studentsLoading}
              timetableId={timetableId!}
            />
          </div>
        </div>

        {/* Multi-Day Timetable - Scrollable */}
        <div className="lg:col-span-3 space-y-4">
          {Array.from({ length: timetableData?.numberOfDays || 1 }, (_, i) => i + 1).map((dayNumber) => {
            const isExpanded = expandedDays.has(dayNumber);
            const dayDate = new Date(timetableData?.startDate || '');
            dayDate.setDate(dayDate.getDate() + (dayNumber - 1));
            
            // Calculate day's time range
            const daySlots = timetableData?.timeSlots?.filter(slot => slot.dayNumber === dayNumber) || [];
            const sortedDaySlots = daySlots.sort((a, b) => a.sortOrder - b.sortOrder);
            
            let dayTimeRange = "";
            if (sortedDaySlots.length > 0) {
              const firstSlot = sortedDaySlots[0];
              const lastSlot = sortedDaySlots[sortedDaySlots.length - 1];
              
              // Calculate end time for last slot
              const [lastHours, lastMinutes] = lastSlot.startTime.split(':').map(Number);
              const lastEndMinutes = lastHours * 60 + lastMinutes + lastSlot.duration;
              const lastEndHours = Math.floor(lastEndMinutes / 60);
              const lastEndMins = lastEndMinutes % 60;
              const lastEndTime = `${lastEndHours.toString().padStart(2, '0')}:${lastEndMins.toString().padStart(2, '0')}`;
              
              // Format times
              const formatTime = (timeString: string) => {
                const [hours, minutes] = timeString.split(':').map(Number);
                const ampm = hours >= 12 ? 'PM' : 'AM';
                const displayHour = hours === 0 ? 12 : hours > 12 ? hours - 12 : hours;
                return `${displayHour}:${minutes.toString().padStart(2, '0')} ${ampm}`;
              };
              
              dayTimeRange = `${formatTime(firstSlot.startTime)} - ${formatTime(lastEndTime)}`;
            }
            
            return (
              <Card key={dayNumber} className="overflow-hidden">
                <CardHeader 
                  className="cursor-pointer hover:bg-gray-50 transition-colors"
                  onClick={() => toggleDayExpansion(dayNumber)}
                  data-testid={`day-header-${dayNumber}`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      {isExpanded ? (
                        <ChevronDown className="h-5 w-5 text-gray-500" />
                      ) : (
                        <ChevronRight className="h-5 w-5 text-gray-500" />
                      )}
                      <CardTitle className="text-lg">
                        Day {dayNumber}
                      </CardTitle>
                      <div className="flex flex-col">
                        <span className="text-sm text-gray-600">
                          {dayDate.toLocaleDateString('en-GB', { 
                            weekday: 'long', 
                            year: 'numeric', 
                            month: 'long', 
                            day: 'numeric' 
                          })}
                        </span>
                        {dayTimeRange && (
                          <span className="text-xs text-gray-500 font-medium">
                            {dayTimeRange}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="text-sm text-gray-500">
                      {isExpanded ? 'Click to collapse' : 'Click to expand'}
                    </div>
                  </div>
                </CardHeader>
                
                {isExpanded && (
                  <CardContent className="p-0">
                    <div className="p-4">
                      <TimetableGrid
                        timetableData={timetableData}
                        timetableId={timetableId!}
                        qualifications={qualifications}
                        selectedDay={dayNumber}
                        onReorderSlots={(slotOrders) => reorderSlotsMutation.mutate(slotOrders)}
                        onCreateBreakLunch={(data) => createBreakLunchMutation.mutate(data)}
                        onDeleteSlot={(slotId) => deleteSlotMutation.mutate(slotId)}
                      />
                    </div>
                  </CardContent>
                )}
              </Card>
            );
          })}
        </div>
      </div>

      {/* Status Card */}
      <Card className="mt-6">
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Timetable Status</h3>
              <div className="flex items-center space-x-4">
                <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium border ${getStatusBadgeClass(timetableData?.status || "draft")}`} data-testid="status-badge">
                  <Clock className="h-4 w-4 mr-2" />
                  {(timetableData?.status || "draft").replace('_', ' ').toUpperCase()}
                </span>
                <span className="text-sm text-gray-600">
                  Last modified:{" "}
                  <span className="font-medium">
                    {timetableData?.updatedAt ? new Date(timetableData.updatedAt).toLocaleString() : ""}
                  </span>
                </span>
              </div>
            </div>
            <div className="flex space-x-3">
              <Button 
                variant="outline" 
                onClick={() => {
                  const link = document.createElement('a');
                  link.href = `/api/timetables/${timetableId}/pdf`;
                  link.download = `${timetableData?.name || 'timetable'}_Timetable.pdf`;
                  document.body.appendChild(link);
                  link.click();
                  document.body.removeChild(link);
                }}
                data-testid="button-export-pdf"
              >
                <Download className="h-4 w-4 mr-2" />
                Export PDF
              </Button>
              <Link href={`/timetables/${timetableId}/preview`}>
                <Button variant="outline" data-testid="button-preview">
                  <Eye className="h-4 w-4 mr-2" />
                  Preview
                </Button>
              </Link>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Add Slot Modal */}
      <AddSlotModal
        isOpen={isAddSlotModalOpen}
        onClose={() => setIsAddSlotModalOpen(false)}
        timetableId={timetableId!}
        qualifications={qualifications || []}
        nextSortOrder={(timetableData?.timeSlots?.length || 0) + 1}
        selectedDay={selectedDay}
        numberOfDays={timetableData?.numberOfDays || 1}
      />
    </div>
  );
}
