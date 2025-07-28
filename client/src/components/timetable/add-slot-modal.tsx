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

const addSlotSchema = insertTimeSlotSchema.extend({
  qualificationId: z.string().min(1, "Qualification is required"),
  startTime: z.string().min(1, "Start time is required"),
  maxStudents: z.coerce.number().int().min(1, "Max students must be at least 1").max(10, "Max students cannot exceed 10"),
  baseDuration: z.coerce.number().int().min(5, "Base duration must be at least 5 minutes").max(60, "Base duration cannot exceed 60 minutes"),
});

type AddSlotForm = z.infer<typeof addSlotSchema>;

interface AddSlotModalProps {
  isOpen: boolean;
  onClose: () => void;
  timetableId: string;
  qualifications: any[];
  nextSortOrder: number;
}

export default function AddSlotModal({ 
  isOpen, 
  onClose, 
  timetableId, 
  qualifications, 
  nextSortOrder 
}: AddSlotModalProps) {
  const { toast } = useToast();

  const form = useForm<AddSlotForm>({
    resolver: zodResolver(addSlotSchema),
    defaultValues: {
      type: "exam",
      startTime: "09:00",
      duration: 45,
      baseDuration: 15,
      maxStudents: 4,
      sortOrder: nextSortOrder,
      timetableId,
    },
  });

  const addSlotMutation = useMutation({
    mutationFn: async (data: AddSlotForm) => {
      const res = await apiRequest("POST", `/api/timetables/${timetableId}/slots`, data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/timetables", timetableId] });
      onClose();
      form.reset();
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

  const onSubmit = (data: AddSlotForm) => {
    const selectedQualification = qualifications.find(q => q.id === data.qualificationId);
    if (selectedQualification) {
      // Calculate duration based on qualification base duration and max students
      const calculatedDuration = selectedQualification.baseDuration * data.maxStudents;
      addSlotMutation.mutate({
        ...data,
        duration: calculatedDuration,
        title: `${selectedQualification.level} ${selectedQualification.genre} Examination`,
      });
    }
  };

  const selectedQualification = qualifications.find(q => q.id === form.watch("qualificationId"));
  const maxStudents = form.watch("maxStudents");
  const baseDuration = form.watch("baseDuration");
  const estimatedDuration = baseDuration && maxStudents 
    ? baseDuration * maxStudents 
    : 0;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Add Exam Slot</DialogTitle>
        </DialogHeader>
        
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" data-testid="form-add-slot">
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
              name="startTime"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Start Time</FormLabel>
                  <FormControl>
                    <Input 
                      type="time" 
                      {...field} 
                      data-testid="input-slot-start-time"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <FormField
              control={form.control}
              name="baseDuration"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Base Duration per Student (minutes)</FormLabel>
                  <FormControl>
                    <Input 
                      type="number" 
                      min="5" 
                      max="60" 
                      {...field} 
                      data-testid="input-slot-base-duration"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="maxStudents"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Max Students</FormLabel>
                  <FormControl>
                    <Input 
                      type="number" 
                      min="1" 
                      max="10" 
                      {...field} 
                      data-testid="input-slot-max-students"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {estimatedDuration > 0 && (
              <div className="text-sm text-gray-600 p-3 bg-gray-50 rounded-md">
                <div className="font-medium">Estimated Duration:</div>
                <div>{estimatedDuration} minutes ({Math.floor(estimatedDuration / 60)}h {estimatedDuration % 60}m)</div>
                <div className="text-xs text-gray-500 mt-1">
                  Based on {baseDuration} min per student × {maxStudents} students
                </div>
              </div>
            )}
            
            <div className="flex justify-end space-x-3 pt-4">
              <Button 
                type="button" 
                variant="outline" 
                onClick={onClose}
                data-testid="button-cancel-add-slot"
              >
                Cancel
              </Button>
              <Button 
                type="submit" 
                disabled={addSlotMutation.isPending}
                data-testid="button-submit-add-slot"
              >
                {addSlotMutation.isPending ? "Adding..." : "Add Slot"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
