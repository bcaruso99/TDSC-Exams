import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Coffee, Utensils, Clock, CheckCircle, AlertTriangle, XCircle } from "lucide-react";
import ExamSlot from "./exam-slot";
import { SortableSlot } from "@/components/ui/sortable-slot";

interface TimetableGridProps {
  timetableData: any;
  timetableId: string;
  qualifications: any[];
  selectedDay: number;
  onReorderSlots: (slotOrders: { slotId: string; sortOrder: number }[]) => void;
  onCreateBreakLunch?: (data: { type: string; title: string; duration: number; dayNumber: number; insertIndex: number }) => void;
  onDeleteSlot?: (slotId: string) => void;
}

export default function TimetableGrid({ timetableData, timetableId, qualifications, selectedDay, onReorderSlots, onCreateBreakLunch, onDeleteSlot }: TimetableGridProps) {
  const [draggedSlotIndex, setDraggedSlotIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const timeSlots = timetableData?.timeSlots || [];

  // Filter slots by selected day and sort them
  const dayTimeSlots = timeSlots.filter(slot => (slot.dayNumber || 1) === selectedDay);
  const sortedTimeSlots = [...dayTimeSlots].sort((a, b) => a.sortOrder - b.sortOrder);

  const handleSlotDragStart = (index: number) => {
    setDraggedSlotIndex(index);
  };

  const handleSlotDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    setDragOverIndex(index);
  };

  const handleSlotDrop = (e: React.DragEvent, dropIndex: number) => {
    e.preventDefault();
    
    // Check if this is a break/lunch being dropped
    try {
      const dropData = JSON.parse(e.dataTransfer.getData("application/json"));
      if ((dropData.type === "break" || dropData.type === "lunch") && onCreateBreakLunch) {
        onCreateBreakLunch({
          type: dropData.type,
          title: dropData.title,
          duration: dropData.duration,
          dayNumber: selectedDay,
          insertIndex: dropIndex
        });
        setDraggedSlotIndex(null);
        setDragOverIndex(null);
        return;
      }
    } catch (error) {
      // Not break/lunch data, continue with slot reordering
    }
    
    if (draggedSlotIndex === null || draggedSlotIndex === dropIndex) {
      setDraggedSlotIndex(null);
      setDragOverIndex(null);
      return;
    }

    // Create new order array
    const reorderedSlots = [...sortedTimeSlots];
    const [draggedSlot] = reorderedSlots.splice(draggedSlotIndex, 1);
    reorderedSlots.splice(dropIndex, 0, draggedSlot);

    // Generate new slot orders
    const slotOrders = reorderedSlots.map((slot, index) => ({
      slotId: slot.id,
      sortOrder: index + 1,
    }));

    onReorderSlots(slotOrders);
    setDraggedSlotIndex(null);
    setDragOverIndex(null);
  };

  const handleSlotDragEnd = () => {
    setDraggedSlotIndex(null);
    setDragOverIndex(null);
  };

  const formatTime = (timeString: string) => {
    const [hours, minutes] = timeString.split(':');
    const hour = parseInt(hours);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
    return `${displayHour}:${minutes} ${ampm}`;
  };

  const getSlotIcon = (type: string) => {
    switch (type) {
      case "break": return <Coffee className="h-5 w-5 text-orange-600" />;
      case "lunch": return <Utensils className="h-5 w-5 text-purple-600" />;
      case "exam": return <Clock className="h-5 w-5 text-blue-600" />;
      default: return <Clock className="h-5 w-5 text-gray-600" />;
    }
  };

  const getSlotBackgroundClass = (type: string) => {
    switch (type) {
      case "break": return "bg-orange-50 border-orange-200";
      case "lunch": return "bg-purple-50 border-purple-200";
      case "exam": return "bg-blue-50 border-blue-200";
      default: return "bg-gray-50 border-gray-200";
    }
  };

  return (
    <Card>
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg">Examination Schedule</CardTitle>
          <div className="flex items-center space-x-4 text-sm">
            <div className="flex items-center">
              <div className="w-3 h-3 bg-green-600 rounded mr-2"></div>
              <span className="text-gray-600">Available</span>
            </div>
            <div className="flex items-center">
              <div className="w-3 h-3 bg-orange-600 rounded mr-2"></div>
              <span className="text-gray-600">Nearly Full</span>
            </div>
            <div className="flex items-center">
              <div className="w-3 h-3 bg-red-600 rounded mr-2"></div>
              <span className="text-gray-600">Full</span>
            </div>
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="p-4">
        {sortedTimeSlots.length > 0 ? (
          <div className="space-y-4">
            {sortedTimeSlots.map((slot, index) => (
              <SortableSlot
                key={slot.id}
                slot={slot}
                index={index}
                onDragStart={handleSlotDragStart}
                onDragOver={handleSlotDragOver}
                onDrop={handleSlotDrop}
                onDragEnd={handleSlotDragEnd}
                isDragging={draggedSlotIndex === index}
                isOver={dragOverIndex === index}
              >
                <div className="flex items-start space-x-4" data-testid={`time-slot-${slot.id}`}>
                  <div className="w-20 text-sm font-medium text-gray-600 pt-4">
                    {formatTime(slot.startTime)}
                  </div>
                  <div className="flex-1">
                    {slot.type === "exam" ? (
                      <ExamSlot
                        slot={slot}
                        timetableId={timetableId}
                        qualifications={qualifications}
                      />
                    ) : (
                      <div className={`border rounded-lg p-4 flex items-center justify-between ${getSlotBackgroundClass(slot.type)}`}>
                        <div className="flex items-center">
                          {getSlotIcon(slot.type)}
                          <div className="ml-3">
                            <h4 className="font-medium text-gray-900">{slot.title}</h4>
                            <div className="text-sm text-gray-600">{slot.duration} minutes</div>
                          </div>
                        </div>
                        {onDeleteSlot && (
                          <button 
                            onClick={() => onDeleteSlot(slot.id)}
                            className="text-gray-400 hover:text-red-600 transition-colors"
                            data-testid={`button-delete-slot-${slot.id}`}
                          >
                            <XCircle className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </SortableSlot>
            ))}
          </div>
        ) : (
          <div
            className="text-center py-12 border-2 border-dashed border-gray-300 rounded-lg"
            onDragOver={(e) => {
              e.preventDefault();
              e.dataTransfer.dropEffect = 'copy';
            }}
            onDrop={(e) => {
              e.preventDefault();
              try {
                const dropData = JSON.parse(e.dataTransfer.getData("application/json"));
                if ((dropData.type === "break" || dropData.type === "lunch") && onCreateBreakLunch) {
                  onCreateBreakLunch({
                    type: dropData.type,
                    title: dropData.title,
                    duration: dropData.duration,
                    dayNumber: selectedDay,
                    insertIndex: 0
                  });
                }
              } catch (error) {
                console.error('Failed to parse drop data:', error);
              }
            }}
            data-testid="empty-timetable-drop-zone"
          >
            <Clock className="h-16 w-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No time slots yet</h3>
            <p className="text-gray-600">
              Start building your timetable by adding exam slots or drag breaks/lunches here.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
