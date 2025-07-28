import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertStudentSchema, insertStudentQualificationSchema, type Student, type Qualification, type StudentQualification } from "@shared/schema";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Users, Plus, Edit, Trash2, Award } from "lucide-react";
import { z } from "zod";
import { isUnauthorizedError } from "@/lib/authUtils";

const createStudentSchema = insertStudentSchema.omit({ schoolId: true }).extend({
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  email: z.string().email().optional().transform(val => val === "" ? undefined : val),
  phone: z.string().optional().transform(val => val === "" ? undefined : val),
  dateOfBirth: z.string().optional().transform(val => val === "" ? undefined : val),
});

type CreateStudentForm = z.infer<typeof createStudentSchema>;
type StudentWithQualifications = Student & { qualifications: StudentQualification[] };

export default function Students() {
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<StudentWithQualifications | null>(null);
  const [isAddQualificationDialogOpen, setIsAddQualificationDialogOpen] = useState(false);
  const { toast } = useToast();

  const { data: students = [], isLoading: studentsLoading } = useQuery<StudentWithQualifications[]>({
    queryKey: ["/api/students"],
    retry: false,
  });

  const { data: qualifications = [] } = useQuery<Qualification[]>({
    queryKey: ["/api/qualifications"],
    retry: false,
  });

  const form = useForm<CreateStudentForm>({
    resolver: zodResolver(createStudentSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      email: "",
      phone: "",
      dateOfBirth: "",
    },
  });

  const qualificationForm = useForm({
    resolver: zodResolver(z.object({
      qualificationId: z.string().min(1, "Qualification is required"),
      level: z.string().min(1, "Level is required"),
      genre: z.string().min(1, "Genre is required"),
    })),
    defaultValues: {
      qualificationId: "",
      level: "",
      genre: "",
    },
  });

  const createStudentMutation = useMutation({
    mutationFn: async (data: CreateStudentForm) => {
      const res = await apiRequest("POST", "/api/students", data);
      return res.json();
    },
    onSuccess: (data, variables, context: any) => {
      queryClient.invalidateQueries({ queryKey: ["/api/students"] });
      
      const shouldClose = context?.shouldClose !== false;
      
      if (shouldClose) {
        setIsCreateDialogOpen(false);
      }
      
      // Reset form for next student
      form.reset();
      
      toast({
        title: "Success",
        description: "Student created successfully",
      });
    },
    onError: (error) => {
      console.error("Student creation error:", error);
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
        description: error.message || "Failed to create student",
        variant: "destructive",
      });
    },
  });

  const deleteStudentMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/students/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/students"] });
      toast({
        title: "Success",
        description: "Student deleted successfully",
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
        description: "Failed to delete student",
        variant: "destructive",
      });
    },
  });

  const addQualificationMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await apiRequest("POST", `/api/students/${selectedStudent!.id}/qualifications`, data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/students"] });
      setIsAddQualificationDialogOpen(false);
      setSelectedStudent(null);
      qualificationForm.reset();
      toast({
        title: "Success",
        description: "Qualification added successfully",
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
        description: "Failed to add qualification",
        variant: "destructive",
      });
    },
  });

  const removeQualificationMutation = useMutation({
    mutationFn: async ({ studentId, qualificationId }: { studentId: string; qualificationId: string }) => {
      await apiRequest("DELETE", `/api/students/${studentId}/qualifications/${qualificationId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/students"] });
      toast({
        title: "Success",
        description: "Qualification removed successfully",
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
        description: "Failed to remove qualification",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: CreateStudentForm, shouldClose: boolean = true) => {
    createStudentMutation.mutate(data, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["/api/students"] });
        
        if (shouldClose) {
          setIsCreateDialogOpen(false);
        }
        
        // Reset form for next student
        form.reset();
        
        toast({
          title: "Success",
          description: "Student created successfully",
        });
      },
    });
  };

  const onAddQualification = (data: any) => {
    addQualificationMutation.mutate(data);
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

  const getGenreBadgeClass = (genre: string) => {
    const lowerGenre = genre.toLowerCase();
    if (lowerGenre.includes("ballet")) return "genre-ballet";
    if (lowerGenre.includes("tap")) return "genre-tap";
    if (lowerGenre.includes("modern")) return "genre-modern";
    if (lowerGenre.includes("jazz")) return "genre-jazz";
    if (lowerGenre.includes("contemporary")) return "genre-contemporary";
    return "bg-gray-100 text-gray-800";
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2" data-testid="text-students-title">
            Students
          </h1>
          <p className="text-gray-600">
            Manage students and their dance qualifications.
          </p>
        </div>
        <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button data-testid="button-add-student">
              <Plus className="h-4 w-4 mr-2" />
              Add Student
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Add New Student</DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <div className="space-y-4" data-testid="form-create-student">
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="firstName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>First Name</FormLabel>
                        <FormControl>
                          <Input 
                            placeholder="Emma" 
                            {...field} 
                            data-testid="input-first-name"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="lastName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Last Name</FormLabel>
                        <FormControl>
                          <Input 
                            placeholder="Thompson" 
                            {...field} 
                            data-testid="input-last-name"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email (Optional)</FormLabel>
                      <FormControl>
                        <Input 
                          type="email"
                          placeholder="emma@example.com" 
                          {...field} 
                          data-testid="input-email"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="phone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Phone (Optional)</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="+1 234 567 8900" 
                          {...field} 
                          data-testid="input-phone"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="dateOfBirth"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Date of Birth (Optional)</FormLabel>
                      <FormControl>
                        <Input 
                          type="date" 
                          {...field} 
                          data-testid="input-date-of-birth"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="flex justify-between space-x-3 pt-4">
                  <Button 
                    type="button" 
                    variant="outline" 
                    onClick={() => setIsCreateDialogOpen(false)}
                    data-testid="button-cancel-create"
                  >
                    Cancel
                  </Button>
                  <div className="flex space-x-2">
                    <Button 
                      type="button"
                      variant="outline"
                      onClick={() => onSubmit(form.getValues(), false)}
                      disabled={createStudentMutation.isPending || !form.formState.isValid}
                      data-testid="button-save-add-another-student"
                    >
                      {createStudentMutation.isPending ? "Saving..." : "Save & Add Another"}
                    </Button>
                    <Button 
                      type="button"
                      onClick={() => onSubmit(form.getValues(), true)}
                      disabled={createStudentMutation.isPending || !form.formState.isValid}
                      data-testid="button-save-close-student"
                    >
                      {createStudentMutation.isPending ? "Saving..." : "Save & Close"}
                    </Button>
                  </div>
                </div>
              </div>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      {studentsLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardHeader>
                <div className="h-6 bg-gray-200 rounded w-3/4"></div>
                <div className="h-4 bg-gray-200 rounded w-1/2"></div>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div className="h-4 bg-gray-200 rounded"></div>
                  <div className="h-4 bg-gray-200 rounded w-2/3"></div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : students.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {students.map((student) => (
            <Card key={student.id} className="hover:shadow-lg transition-shadow" data-testid={`card-student-${student.id}`}>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <CardTitle className="text-lg mb-2">
                      {student.firstName} {student.lastName}
                    </CardTitle>
                    {student.email && (
                      <p className="text-sm text-gray-600">{student.email}</p>
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {student.phone && (
                    <div className="text-sm text-gray-600">
                      Phone: {student.phone}
                    </div>
                  )}

                  {student.dateOfBirth && (
                    <div className="text-sm text-gray-600">
                      Born: {new Date(student.dateOfBirth).toLocaleDateString()}
                    </div>
                  )}

                  {/* Qualifications */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="text-sm font-medium text-gray-700">Qualifications</h4>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setSelectedStudent(student);
                          setIsAddQualificationDialogOpen(true);
                        }}
                        data-testid={`button-add-qualification-${student.id}`}
                      >
                        <Plus className="h-3 w-3" />
                      </Button>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {student.qualifications && student.qualifications.length > 0 ? (
                        student.qualifications.map((qual: any) => (
                          <div key={qual.id} className="flex items-center">
                            <Badge className={`text-xs mr-1 ${getLevelBadgeClass(qual.level)}`}>
                              {qual.level}
                            </Badge>
                            <Badge className={`text-xs ${getGenreBadgeClass(qual.genre)}`}>
                              {qual.genre}
                            </Badge>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-4 w-4 p-0 ml-1"
                              onClick={() => removeQualificationMutation.mutate({
                                studentId: student.id,
                                qualificationId: qual.qualificationId
                              })}
                              data-testid={`button-remove-qualification-${qual.id}`}
                            >
                              ×
                            </Button>
                          </div>
                        ))
                      ) : (
                        <span className="text-xs text-gray-500">No qualifications yet</span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center space-x-2 pt-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1"
                      data-testid={`button-edit-${student.id}`}
                    >
                      <Edit className="h-4 w-4 mr-2" />
                      Edit
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => deleteStudentMutation.mutate(student.id)}
                      disabled={deleteStudentMutation.isPending}
                      data-testid={`button-delete-${student.id}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="text-center py-12">
            <Users className="h-16 w-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-900 mb-2">No students yet</h3>
            <p className="text-gray-600 mb-6">
              Add your first student to start managing dance qualifications.
            </p>
            <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
              <DialogTrigger asChild>
                <Button data-testid="button-add-first-student">
                  <Plus className="h-4 w-4 mr-2" />
                  Add Your First Student
                </Button>
              </DialogTrigger>
            </Dialog>
          </CardContent>
        </Card>
      )}

      {/* Add Qualification Dialog */}
      <Dialog open={isAddQualificationDialogOpen} onOpenChange={setIsAddQualificationDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              Add Qualification for {selectedStudent?.firstName} {selectedStudent?.lastName}
            </DialogTitle>
          </DialogHeader>
          <Form {...qualificationForm}>
            <form onSubmit={qualificationForm.handleSubmit(onAddQualification)} className="space-y-4" data-testid="form-add-qualification">
              <FormField
                control={qualificationForm.control}
                name="qualificationId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Qualification</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-qualification">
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
                          <SelectItem value="no-qualifications" disabled>No qualifications available</SelectItem>
                        )}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={qualificationForm.control}
                name="level"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Level</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="Grade 3" 
                        {...field} 
                        data-testid="input-qualification-level"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={qualificationForm.control}
                name="genre"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Genre</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="Ballet" 
                        {...field} 
                        data-testid="input-qualification-genre"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="flex justify-end space-x-2 pt-4">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => {
                    setIsAddQualificationDialogOpen(false);
                    setSelectedStudent(null);
                    qualificationForm.reset();
                  }}
                  data-testid="button-cancel-qualification"
                >
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  disabled={addQualificationMutation.isPending}
                  data-testid="button-submit-qualification"
                >
                  {addQualificationMutation.isPending ? "Adding..." : "Add Qualification"}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
