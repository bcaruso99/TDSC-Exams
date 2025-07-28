import { useMutation } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertTimeSlotSchema } from "@shared/schema";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { z } from "zod";
import { isUnauthorizedError } from "@/lib/authUtils";

const addSlotSchema = z.object({
  qualificationId: z.string().min(1, "Qualification is required"),
  dayNumber: z.coerce.number().int().min(1, "Day number is required"),
});

type AddSlotForm = z.infer<typeof addSlotSchema>;

interface AddSlotModalProps {
  isOpen: boolean;
  onClose: () => void;
  timetableId: string;
  qualifications: any[];
  nextSortOrder: number;
  selectedDay: number;
  numberOfDays?: number;
}

export default function AddSlotModal({ 
  isOpen, 
  onClose, 
  timetableId, 
  qualifications, 
  nextSortOrder,
  selectedDay,
  numberOfDays = 1
}: AddSlotModalProps) {
  const { toast } = useToast();

  const form = useForm<AddSlotForm>({
    resolver: zodResolver(addSlotSchema),
    defaultValues: {
      qualificationId: "",
      dayNumber: selectedDay,
    },
  });

  const addSlotMutation = useMutation({
    mutationFn: async (data: AddSlotForm) => {
      // Find the selected qualification to get its properties
      const selectedQualification = qualifications.find(q => q.id === data.qualificationId);
      if (!selectedQualification) {
        throw new Error("Qualification not found");
      }

      // Create slot data with qualification-derived values
      const slotData = {
        type: "exam" as const,
        qualificationId: data.qualificationId,
        dayNumber: data.dayNumber,
        startTime: "09:00", // Will be auto-calculated by backend
        duration: selectedQualification.baseDuration || 15, // Start with base duration
        baseDuration: selectedQualification.baseDuration || 15,
        maxStudents: selectedQualification.maxStudents || 4,
        sortOrder: nextSortOrder,
        timetableId,
      };

      const res = await apiRequest("POST", `/api/timetables/${timetableId}/slots`, slotData);
      return res.json();
    },
    onSuccess: (data, variables, context: any) => {
      queryClient.invalidateQueries({ queryKey: ["/api/timetables", timetableId] });
      
      const shouldClose = context?.shouldClose !== false;
      
      if (shouldClose) {
        onClose();
      }
      
      // Reset form for next slot
      form.reset({
        qualificationId: "",
        dayNumber: selectedDay,
      });
      
      toast({
        title: "Success",
        description: "Exam slot added successfully",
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
        description: "Failed to add exam slot",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: AddSlotForm, shouldClose: boolean = true) => {
    addSlotMutation.mutate(data, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["/api/timetables", timetableId] });
        
        if (shouldClose) {
          onClose();
        }
        
        // Reset form for next slot
        form.reset({
          qualificationId: "",
          dayNumber: selectedDay,
        });
        
        toast({
          title: "Success",
          description: "Exam slot added successfully",
        });
      },
    });
  };



  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Add Exam Slot</DialogTitle>
        </DialogHeader>
        
        <Form {...form}>
          <div className="space-y-4" data-testid="form-add-slot">
            <FormField
              control={form.control}
              name="qualificationId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Qualification</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger data-testid="select-slot-qualification">
                        <SelectValue placeholder="Select a qualification" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {qualifications.length > 0 ? (
                        qualifications.map((qual) => (
                          <SelectItem key={qual.id} value={qual.id} data-testid={`option-qualification-${qual.id}`}>
                            {qual.level} - {qual.genre}
                          </SelectItem>
                        ))
                      ) : (
                        <SelectItem value="no-qualifications" disabled>
                          No qualifications available
                        </SelectItem>
                      )}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="dayNumber"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Day</FormLabel>
                  <Select onValueChange={(value) => field.onChange(parseInt(value))} defaultValue={field.value?.toString()}>
                    <FormControl>
                      <SelectTrigger data-testid="select-slot-day">
                        <SelectValue placeholder="Select a day" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {Array.from({ length: numberOfDays }, (_, i) => i + 1).map((day) => (
                        <SelectItem key={day} value={day.toString()} data-testid={`option-day-${day}`}>
                          Day {day}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            {/* Show qualification details when selected */}
            {form.watch("qualificationId") && (
              <div className="bg-gray-50 rounded-lg p-4 space-y-2">
                <h4 className="font-medium text-gray-900">Exam Slot Details</h4>
                {(() => {
                  const selectedQualification = qualifications.find(q => q.id === form.watch("qualificationId"));
                  if (!selectedQualification) return null;
                  
                  return (
                    <div className="grid grid-cols-2 gap-4 text-sm text-gray-600">
                      <div>
                        <span className="font-medium">Duration per student:</span> {selectedQualification.baseDuration} minutes
                      </div>
                      <div>
                        <span className="font-medium">Max students:</span> {selectedQualification.maxStudents}
                      </div>
                      <div className="col-span-2">
                        <span className="font-medium">Exam fee:</span> {new Intl.NumberFormat("en-GB", {
                          style: "currency",
                          currency: "GBP",
                        }).format((selectedQualification.examFee || 0) / 100)} per student
                      </div>
                    </div>
                  );
                })()}
                <p className="text-xs text-gray-500 mt-2">
                  Start time will be automatically calculated based on the timetable sequence.
                </p>
              </div>
            )}
            
            <div className="flex justify-between space-x-3 pt-4">
              <Button 
                type="button" 
                variant="outline" 
                onClick={onClose}
                data-testid="button-cancel-add-slot"
              >
                Cancel
              </Button>
              <div className="flex space-x-2">
                <Button 
                  type="button"
                  variant="outline"
                  onClick={() => onSubmit(form.getValues(), false)}
                  disabled={addSlotMutation.isPending || !form.formState.isValid}
                  data-testid="button-save-add-another"
                >
                  {addSlotMutation.isPending ? "Saving..." : "Save & Add Another"}
                </Button>
                <Button 
                  type="button"
                  onClick={() => onSubmit(form.getValues(), true)}
                  disabled={addSlotMutation.isPending || !form.formState.isValid}
                  data-testid="button-save-close"
                >
                  {addSlotMutation.isPending ? "Saving..." : "Save & Close"}
                </Button>
              </div>
            </div>
          </div>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
