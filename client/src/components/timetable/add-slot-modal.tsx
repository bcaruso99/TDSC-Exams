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
import { useAuth } from "@/hooks/useAuth";
import { Coffee, Clock, Utensils } from "lucide-react";

const addSlotSchema = z.object({
  slotType: z.enum(["exam", "break", "lunch"]),
  genre: z.string().optional(),
  level: z.string().optional(),
  assessmentType: z.string().optional(),
  dayNumber: z.coerce.number().int().min(1, "Day number is required"),
  title: z.string().optional(),
  duration: z.coerce.number().int().min(1).optional(),
}).refine((data) => {
  // For exam slots, require genre, level, and assessmentType
  if (data.slotType === "exam") {
    return data.genre && data.level && data.assessmentType;
  }
  // For break/lunch slots, require title and duration
  if (data.slotType === "break" || data.slotType === "lunch") {
    return data.title && data.duration;
  }
  return true;
}, {
  message: "Please fill in all required fields for the selected slot type",
  path: ["slotType"]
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
  const { user } = useAuth();
  const [availableGenres, setAvailableGenres] = useState<string[]>([]);
  const [availableLevels, setAvailableLevels] = useState<string[]>([]);
  const [availableAssessmentTypes, setAvailableAssessmentTypes] = useState<string[]>([]);
  const [selectedQualification, setSelectedQualification] = useState<any>(null);
  const [defaultDurations, setDefaultDurations] = useState({ breakDuration: 30, lunchDuration: 60 });
  
  const isSystemAdmin = user?.role === 'system_admin';

  const form = useForm<AddSlotForm>({
    resolver: zodResolver(addSlotSchema),
    defaultValues: {
      slotType: "exam",
      genre: "",
      level: "",
      assessmentType: "",
      dayNumber: selectedDay,
      title: "",
      duration: 30,
    },
  });

  // Get unique genres and levels from qualifications
  useEffect(() => {
    const genres = Array.from(new Set(qualifications.map(q => q.genre))).sort();
    setAvailableGenres(genres);
    
    // Fetch default durations for breaks and lunches
    const fetchDefaultDurations = async () => {
      try {
        const res = await apiRequest('/api/settings/default-durations', 'GET');
        const data = await res.json();
        setDefaultDurations(data);
      } catch (error) {
        console.error('Failed to fetch default durations:', error);
        // Keep defaults if fetch fails
      }
    };
    
    fetchDefaultDurations();
  }, [qualifications]);

  // Cascading filter system: Genre → Level → Assessment Type
  const selectedSlotType = form.watch("slotType");
  const selectedGenre = form.watch("genre");
  const selectedLevel = form.watch("level");
  const selectedAssessmentType = form.watch("assessmentType");

  // Update available levels when genre changes
  useEffect(() => {
    if (selectedGenre) {
      const qualificationsForGenre = qualifications.filter(q => q.genre === selectedGenre);
      const uniqueLevels = Array.from(new Set(qualificationsForGenre.map(q => q.level))).sort();
      
      setAvailableLevels(uniqueLevels);
      
      // Reset level and assessment type if current level is not available for this genre
      if (selectedLevel && !uniqueLevels.includes(selectedLevel)) {
        form.setValue("level", "");
        form.setValue("assessmentType", "");
        setAvailableAssessmentTypes([]);
      }
      setSelectedQualification(null);
    } else {
      setAvailableLevels([]);
      setAvailableAssessmentTypes([]);
      form.setValue("level", "");
      form.setValue("assessmentType", "");
      setSelectedQualification(null);
    }
  }, [selectedGenre, form, qualifications]);

  // Update available assessment types when genre + level changes
  useEffect(() => {
    if (selectedGenre && selectedLevel) {
      const qualificationsForGenreAndLevel = qualifications.filter(q => 
        q.genre === selectedGenre && q.level === selectedLevel
      );
      const uniqueAssessmentTypes = Array.from(new Set(qualificationsForGenreAndLevel.map(q => q.assessmentType))).sort();
      
      setAvailableAssessmentTypes(uniqueAssessmentTypes);
      
      // Reset assessment type if current selection is not available for this genre + level combination
      if (selectedAssessmentType && !uniqueAssessmentTypes.includes(selectedAssessmentType)) {
        form.setValue("assessmentType", "");
      }
      setSelectedQualification(null);
    } else {
      setAvailableAssessmentTypes([]);
      form.setValue("assessmentType", "");
      setSelectedQualification(null);
    }
  }, [selectedGenre, selectedLevel, form, qualifications]);

  // Find the qualification when genre, level, and assessment type are selected
  useEffect(() => {
    if (selectedGenre && selectedLevel && selectedAssessmentType) {
      const qualification = qualifications.find(q => 
        q.genre === selectedGenre && 
        q.level === selectedLevel && 
        q.assessmentType === selectedAssessmentType
      );
      setSelectedQualification(qualification);
    } else {
      setSelectedQualification(null);
    }
  }, [selectedGenre, selectedLevel, selectedAssessmentType, qualifications]);

  // Reset form fields when slot type changes
  useEffect(() => {
    if (selectedSlotType === "break" || selectedSlotType === "lunch") {
      // Clear exam-specific fields
      form.setValue("genre", "");
      form.setValue("level", "");
      form.setValue("assessmentType", "");
      setSelectedQualification(null);
      
      // Set default values for break/lunch
      if (!form.getValues("title")) {
        form.setValue("title", selectedSlotType === "lunch" ? "Lunch Break" : "Break");
      }
      if (!form.getValues("duration")) {
        form.setValue("duration", selectedSlotType === "lunch" ? 60 : 30);
      }
    } else if (selectedSlotType === "exam") {
      // Clear break/lunch specific fields
      form.setValue("title", "");
      form.setValue("duration", undefined);
    }
  }, [selectedSlotType, form]);

  const addSlotMutation = useMutation({
    mutationFn: async (data: AddSlotForm) => {
      let slotData;

      if (data.slotType === "exam") {
        // Find the selected qualification to get its properties
        const qualification = qualifications.find(q => 
          q.genre === data.genre && 
          q.level === data.level && 
          q.assessmentType === data.assessmentType
        );
        if (!qualification) {
          throw new Error("Qualification not found for selected genre, level, and assessment type");
        }

        // Create slot data with qualification-derived values
        slotData = {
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
      } else {
        // Create break or lunch slot
        slotData = {
          type: data.slotType as "break" | "lunch",
          dayNumber: data.dayNumber,
          startTime: "09:00", // Will be auto-calculated by backend
          duration: data.duration || (data.slotType === "lunch" ? defaultDurations.lunchDuration : defaultDurations.breakDuration),
          baseDuration: data.duration || (data.slotType === "lunch" ? defaultDurations.lunchDuration : defaultDurations.breakDuration),
          title: data.title || (data.slotType === "lunch" ? "Lunch Break" : "Break"),
          sortOrder: nextSortOrder,
          timetableId,
        };
      }

      const res = await apiRequest(`/api/timetables/${timetableId}/slots`, "POST", slotData);
      return res.json();
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["/api/timetables", timetableId] });
      toast({
        title: "Success",
        description: `${variables.slotType === "exam" ? "Exam slot" : variables.slotType === "lunch" ? "Lunch break" : "Break"} added successfully`,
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
        description: "Failed to add slot",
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
              slotType: "exam",
              genre: "",
              level: "",
              assessmentType: "",
              dayNumber: selectedDay,
              title: "",
              duration: 30,
            });
            setSelectedQualification(null);
          }
        },
      });
    })();
  };



  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-lg max-h-[95vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle>
            {selectedSlotType === "exam" ? "Add Exam Slot" : 
             selectedSlotType === "lunch" ? "Add Lunch Break" : "Add Break"}
          </DialogTitle>
        </DialogHeader>
        
        <Form {...form}>
          <div className="space-y-4 overflow-y-auto flex-1 pr-2 min-h-0" data-testid="form-add-slot">
            {/* Slot Type Selection (System Admin Only) */}
            {isSystemAdmin && (
              <FormField
                control={form.control}
                name="slotType"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Slot Type</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-slot-type">
                          <SelectValue placeholder="Select slot type" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="exam" data-testid="option-slot-type-exam">
                          <div className="flex items-center gap-2">
                            <Clock className="h-4 w-4" />
                            Exam Slot
                          </div>
                        </SelectItem>
                        <SelectItem value="break" data-testid="option-slot-type-break">
                          <div className="flex items-center gap-2">
                            <Coffee className="h-4 w-4" />
                            Break
                          </div>
                        </SelectItem>
                        <SelectItem value="lunch" data-testid="option-slot-type-lunch">
                          <div className="flex items-center gap-2">
                            <Utensils className="h-4 w-4" />
                            Lunch Break
                          </div>
                        </SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            {/* Exam Slot Fields */}
            {selectedSlotType === "exam" && (
              <>
                <div className="text-sm text-gray-600 mb-2 p-3 bg-blue-50 rounded-lg">
                  <div className="font-medium text-blue-900 mb-1">Select qualification details:</div>
                  <div className="text-blue-700">
                    1. First choose the dance genre (Ballet, Tap, Modern, etc.)
                    <br />
                    2. Then select the level (available levels will be filtered by genre)
                    <br />
                    3. Finally pick the assessment type (options filtered by genre + level)
                  </div>
                </div>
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

                <FormField
                  control={form.control}
                  name="assessmentType"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Assessment Type</FormLabel>
                      <Select 
                        onValueChange={field.onChange} 
                        value={field.value}
                        disabled={!selectedGenre || !selectedLevel}
                      >
                        <FormControl>
                          <SelectTrigger data-testid="select-slot-assessment-type">
                            <SelectValue placeholder={
                              !selectedGenre ? "Select genre first" :
                              !selectedLevel ? "Select level first" :
                              "Select assessment type"
                            } />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {availableAssessmentTypes.length > 0 ? (
                            availableAssessmentTypes.map((type) => (
                              <SelectItem key={type} value={type} data-testid={`option-assessment-type-${type}`}>
                                {type.replace('_', ' ').replace(/\b\w/g, (l: string) => l.toUpperCase())}
                              </SelectItem>
                            ))
                          ) : (
                            <SelectItem value="no-types" disabled>
                              {!selectedGenre ? "Select a genre first" :
                               !selectedLevel ? "Select a level first" :
                               "No assessment types available for this genre and level"}
                            </SelectItem>
                          )}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {selectedQualification && (
                  <div className="p-3 bg-blue-50 rounded-lg text-sm border border-blue-200">
                    <div className="font-medium text-blue-900 mb-2">Qualification Details:</div>
                    <div className="text-blue-800 space-y-1">
                      <div>Assessment Type: {selectedQualification.assessmentType?.replace('_', ' ').replace(/\b\w/g, (l: string) => l.toUpperCase())}</div>
                      <div>Base Duration: {selectedQualification.baseDuration} minutes</div>
                      <div>Student Breakpoint: {selectedQualification.studentQuantityBreakpoint || 3}</div>
                      <div>Max Duration: {selectedQualification.maxDuration} minutes</div>
                      <div>Max Students: {selectedQualification.maxStudents}</div>
                      <div>Exam Fee: £{(selectedQualification.examFee / 100).toFixed(2)} per student</div>
                      <div className="font-medium mt-2 pt-2 border-t border-blue-200">
                        Duration System:
                      </div>
                      <div className="text-xs">
                        • If student count ≤ {selectedQualification.studentQuantityBreakpoint || 3}: Use {selectedQualification.baseDuration} minutes
                      </div>
                      <div className="text-xs">
                        • If student count &gt; {selectedQualification.studentQuantityBreakpoint || 3}: Use {selectedQualification.maxDuration} minutes
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}

            {/* Break/Lunch Slot Fields */}
            {(selectedSlotType === "break" || selectedSlotType === "lunch") && (
              <>
                <FormField
                  control={form.control}
                  name="title"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Title</FormLabel>
                      <FormControl>
                        <Input 
                          {...field} 
                          placeholder={selectedSlotType === "lunch" ? "Lunch Break" : "Coffee Break"}
                          data-testid="input-slot-title"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="duration"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Duration (minutes)</FormLabel>
                      <FormControl>
                        <Input 
                          type="number"
                          min="5"
                          max="120"
                          {...field} 
                          placeholder={selectedSlotType === "lunch" ? defaultDurations.lunchDuration.toString() : defaultDurations.breakDuration.toString()}
                          data-testid="input-slot-duration"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </>
            )}

            {/* Day Selection */}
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
          </div>
          
          {/* Actions - Fixed at bottom */}
          <div className="flex justify-between space-x-3 pt-4 border-t mt-4 bg-white">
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
                disabled={addSlotMutation.isPending || (selectedSlotType === "exam" && !selectedQualification)}
                data-testid="button-save-add-another"
              >
                {addSlotMutation.isPending ? "Saving..." : "Save & Add Another"}
              </Button>
              <Button 
                type="button"
                onClick={() => handleSubmit(true)}
                disabled={addSlotMutation.isPending || (selectedSlotType === "exam" && !selectedQualification)}
                data-testid="button-save-close"
              >
                {addSlotMutation.isPending ? "Saving..." : "Save & Close"}
              </Button>
            </div>
          </div>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
