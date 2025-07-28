import { useMutation } from "@tanstack/react-query";
import { useState, useEffect } from "react";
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
  genre: z.string().min(1, "Genre is required"),
  level: z.string().min(1, "Level is required"),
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
  const [availableGenres, setAvailableGenres] = useState<string[]>([]);
  const [availableLevels, setAvailableLevels] = useState<string[]>([]);
  const [selectedQualification, setSelectedQualification] = useState<any>(null);

  const form = useForm<AddSlotForm>({
    resolver: zodResolver(addSlotSchema),
    defaultValues: {
      genre: "",
      level: "",
      dayNumber: selectedDay,
    },
  });

  // Get unique genres and levels from qualifications
  useEffect(() => {
    const genres = [...new Set(qualifications.map(q => q.genre))].sort();
    setAvailableGenres(genres);
  }, [qualifications]);

  // Update available levels when genre changes
  const selectedGenre = form.watch("genre");
  const selectedLevel = form.watch("level");

  useEffect(() => {
    if (selectedGenre) {
      const levelsForGenre = qualifications
        .filter(q => q.genre === selectedGenre)
        .map(q => q.level);
      const uniqueLevels = [...new Set(levelsForGenre)].sort();
      setAvailableLevels(uniqueLevels);
      
      // Reset level if current selection is not available for this genre
      if (selectedLevel && !uniqueLevels.includes(selectedLevel)) {
        form.setValue("level", "");
        setSelectedQualification(null);
      }
    } else {
      setAvailableLevels([]);
      form.setValue("level", "");
      setSelectedQualification(null);
    }
  }, [selectedGenre, form, qualifications, selectedLevel]);

  // Find the qualification when both genre and level are selected
  useEffect(() => {
    if (selectedGenre && selectedLevel) {
      const qualification = qualifications.find(q => 
        q.genre === selectedGenre && q.level === selectedLevel
      );
      setSelectedQualification(qualification);
    } else {
      setSelectedQualification(null);
    }
  }, [selectedGenre, selectedLevel, qualifications]);

  const addSlotMutation = useMutation({
    mutationFn: async (data: AddSlotForm) => {
      // Find the selected qualification to get its properties
      const qualification = qualifications.find(q => 
        q.genre === data.genre && q.level === data.level
      );
      if (!qualification) {
        throw new Error("Qualification not found for selected genre and level");
      }

      // Create slot data with qualification-derived values
      const slotData = {
        type: "exam" as const,
        qualificationId: qualification.id,
        dayNumber: data.dayNumber,
        startTime: "09:00", // Will be auto-calculated by backend
        duration: qualification.baseDuration || 15, // Start with base duration
        baseDuration: qualification.baseDuration || 15,
        maxStudents: qualification.maxStudents || 4,
        sortOrder: nextSortOrder,
        timetableId,
      };

      const res = await apiRequest("POST", `/api/timetables/${timetableId}/slots`, slotData);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/timetables", timetableId] });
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

  const handleSubmit = (shouldClose: boolean = true) => {
    form.handleSubmit((data) => {
      addSlotMutation.mutate(data, {
        onSuccess: () => {
          if (shouldClose) {
            onClose();
          } else {
            // Reset form for next slot but keep modal open
            form.reset({
              genre: "",
              level: "",
              dayNumber: selectedDay,
            });
            setSelectedQualification(null);
          }
        },
      });
    })();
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
              name="genre"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Genre</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger data-testid="select-slot-genre">
                        <SelectValue placeholder="Select a dance genre" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {availableGenres.length > 0 ? (
                        availableGenres.map((genre) => (
                          <SelectItem key={genre} value={genre} data-testid={`option-genre-${genre.toLowerCase()}`}>
                            {genre}
                          </SelectItem>
                        ))
                      ) : (
                        <SelectItem value="no-genres" disabled>
                          No genres available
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
              name="level"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Level</FormLabel>
                  <Select 
                    onValueChange={field.onChange} 
                    value={field.value}
                    disabled={!selectedGenre}
                  >
                    <FormControl>
                      <SelectTrigger data-testid="select-slot-level">
                        <SelectValue placeholder={selectedGenre ? "Select a level" : "Select genre first"} />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {availableLevels.length > 0 ? (
                        availableLevels.map((level) => (
                          <SelectItem key={level} value={level} data-testid={`option-level-${level.toLowerCase()}`}>
                            {level}
                          </SelectItem>
                        ))
                      ) : (
                        <SelectItem value="no-levels" disabled>
                          {selectedGenre ? "No levels available for this genre" : "Select a genre first"}
                        </SelectItem>
                      )}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            {selectedQualification && (
              <div className="p-3 bg-gray-50 rounded-lg text-sm">
                <div className="font-medium text-gray-900 mb-1">Qualification Details:</div>
                <div className="text-gray-600">
                  <div>Duration: {selectedQualification.baseDuration} minutes per student</div>
                  <div>Max Students: {selectedQualification.maxStudents}</div>
                  <div>Exam Fee: £{(selectedQualification.examFee / 100).toFixed(2)} per student</div>
                </div>
              </div>
            )}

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
                  onClick={() => handleSubmit(false)}
                  disabled={addSlotMutation.isPending || !form.formState.isValid}
                  data-testid="button-save-add-another"
                >
                  {addSlotMutation.isPending ? "Saving..." : "Save & Add Another"}
                </Button>
                <Button 
                  type="button"
                  onClick={() => handleSubmit(true)}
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
