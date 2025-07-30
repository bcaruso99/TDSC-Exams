import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Link } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertStudentSchema, insertStudentQualificationSchema, type Student, type Qualification, type StudentQualification } from "@shared/schema";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Users, Plus, Edit, Trash2, Award, CheckCircle, XCircle, AlertTriangle, ArrowRightLeft, Search } from "lucide-react";
import { TransferStudentDialog } from "@/components/students/transfer-student-dialog";
import { TransferCodeLookup } from "@/components/students/transfer-code-lookup";
import { z } from "zod";
import { isUnauthorizedError } from "@/lib/authUtils";

const createStudentSchema = insertStudentSchema.omit({ schoolId: true }).extend({
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  dateOfBirth: z.string().min(1, "Date of birth is required"),
  email: z.string().email().optional().transform(val => val === "" ? undefined : val),
  phone: z.string().optional().transform(val => val === "" ? undefined : val),
  isActive: z.boolean().default(true),
});

type CreateStudentForm = z.infer<typeof createStudentSchema>;
type StudentWithQualifications = Student & { qualifications: StudentQualification[] };

export default function Students() {
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<StudentWithQualifications | null>(null);
  const [isAddQualificationDialogOpen, setIsAddQualificationDialogOpen] = useState(false);
  const [duplicateData, setDuplicateData] = useState<{
    existingStudent: any;
    formData: CreateStudentForm;
  } | null>(null);
  const [showDuplicateDialog, setShowDuplicateDialog] = useState(false);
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
      dateOfBirth: "",
      email: "",
      phone: "",
      isActive: true,
    },
  });

  const editForm = useForm<CreateStudentForm>({
    resolver: zodResolver(createStudentSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      dateOfBirth: "",
      email: "",
      phone: "",
      isActive: true,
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
    mutationFn: async (data: CreateStudentForm & { confirmDuplicate?: boolean }) => {
      const res = await apiRequest("/api/students", "POST", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/students"] });
      setIsCreateDialogOpen(false);
      form.reset();
      setDuplicateData(null);
      setShowDuplicateDialog(false);
      toast({
        title: "Success",
        description: "Student created successfully",
      });
    },
    onError: (error: any) => {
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
      
      // Handle duplicate student error (409 status)
      if (error.message.includes('409:') && error.message.includes('Duplicate student found')) {
        try {
          const errorData = JSON.parse(error.message.split(':: ')[1]);
          setDuplicateData({
            existingStudent: errorData.existingStudent,
            formData: form.getValues()
          });
          setShowDuplicateDialog(true);
          return;
        } catch (parseError) {
          console.error("Error parsing duplicate response:", parseError);
        }
      }
      
      toast({
        title: "Error",
        description: error.message || "Failed to create student",
        variant: "destructive",
      });
    },
  });

  const updateStudentMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: CreateStudentForm }) => {
      const res = await apiRequest("PUT", `/api/students/${id}`, data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/students"] });
      setIsEditDialogOpen(false);
      toast({
        title: "Success",
        description: "Student updated successfully",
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
        description: error.message || "Failed to update student",
        variant: "destructive",
      });
    },
  });

  const toggleStatusMutation = useMutation({
    mutationFn: async ({ id, isActive }: { id: string; isActive: boolean }) => {
      const res = await apiRequest("PATCH", `/api/students/${id}/toggle-status`, { isActive });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/students"] });
      toast({
        title: "Success",
        description: "Student status updated successfully",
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
        description: error.message || "Failed to update student status",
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
      const res = await apiRequest(`/api/students/${selectedStudent!.id}/qualifications`, "POST", data);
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
    createStudentMutation.mutate(data);
  };

  const handleConfirmDuplicate = () => {
    if (duplicateData) {
      createStudentMutation.mutate({
        ...duplicateData.formData,
        confirmDuplicate: true
      });
    }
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
        <div className="flex space-x-2">
          <TransferCodeLookup />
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
                  name="dateOfBirth"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Date of Birth</FormLabel>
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
                  name="isActive"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                      <div className="space-y-0.5">
                        <FormLabel className="text-base">
                          Student Status
                        </FormLabel>
                        <div className="text-sm text-muted-foreground">
                          Active students can be assigned to exam timetables
                        </div>
                      </div>
                      <FormControl>
                        <Switch
                          checked={field.value}
                          onCheckedChange={field.onChange}
                          data-testid="switch-student-active"
                        />
                      </FormControl>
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
      </div>

      {studentsLoading ? (
        <Card>
          <CardContent className="p-6">
            <div className="space-y-4">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="animate-pulse flex items-center space-x-4">
                  <div className="h-4 bg-gray-200 rounded w-8"></div>
                  <div className="h-4 bg-gray-200 rounded w-32"></div>
                  <div className="h-4 bg-gray-200 rounded w-48"></div>
                  <div className="h-4 bg-gray-200 rounded w-24"></div>
                  <div className="h-4 bg-gray-200 rounded w-16"></div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      ) : students.length > 0 ? (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-16">ID</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Contact</TableHead>
                  <TableHead>Date of Birth</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Transfer</TableHead>
                  <TableHead>Qualifications</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {students.map((student) => (
                  <TableRow key={student.id} data-testid={`row-student-${student.id}`}>
                    <TableCell className="font-mono text-xs text-gray-500">
                      {student.studentId}
                    </TableCell>
                    <TableCell>
                      <div className="font-medium">
                        <Link href={`/students/${student.id}`}>
                          <button className="text-left hover:text-blue-600 hover:underline transition-colors" data-testid={`link-student-${student.id}`}>
                            {student.firstName} {student.lastName}
                          </button>
                        </Link>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="space-y-1">
                        {student.email && (
                          <div className="text-sm text-gray-600">{student.email}</div>
                        )}
                        {student.phone && (
                          <div className="text-sm text-gray-600">{student.phone}</div>
                        )}
                        {!student.email && !student.phone && (
                          <span className="text-sm text-gray-400">No contact info</span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      {student.dateOfBirth ? (
                        <span className="text-sm">
                          {new Date(student.dateOfBirth).toLocaleDateString()}
                        </span>
                      ) : (
                        <span className="text-sm text-gray-400">Not set</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        {student.isActive ? (
                          <>
                            <CheckCircle className="h-4 w-4 text-green-500" />
                            <span className="text-sm text-green-700">Active</span>
                          </>
                        ) : (
                          <>
                            <XCircle className="h-4 w-4 text-red-500" />
                            <span className="text-sm text-red-700">Inactive</span>
                          </>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      {(student as any).transfer ? (
                        <div className="space-y-1">
                          <div className="text-xs font-mono text-gray-600">
                            {(student as any).transfer.transferCode}
                          </div>
                          <Badge 
                            variant={
                              (student as any).transfer.status === 'pending' ? 'secondary' :
                              (student as any).transfer.status === 'approved' ? 'default' : 'destructive'
                            }
                            className="text-xs"
                          >
                            {(student as any).transfer.status}
                          </Badge>
                        </div>
                      ) : (
                        <span className="text-sm text-gray-400">-</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1 items-center">
                        {student.qualifications && student.qualifications.length > 0 ? (
                          <>
                            {student.qualifications.map((qual: any) => (
                              <div key={qual.id} className="flex items-center gap-1">
                                <Badge className={`text-xs ${getLevelBadgeClass(qual.level)}`}>
                                  {qual.level}
                                </Badge>
                                <Badge className={`text-xs ${getGenreBadgeClass(qual.genre)}`}>
                                  {qual.genre}
                                </Badge>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="h-4 w-4 p-0"
                                  onClick={() => removeQualificationMutation.mutate({
                                    studentId: student.id,
                                    qualificationId: qual.qualificationId
                                  })}
                                  data-testid={`button-remove-qualification-${qual.id}`}
                                >
                                  ×
                                </Button>
                              </div>
                            ))}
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
                          </>
                        ) : (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setSelectedStudent(student);
                              setIsAddQualificationDialogOpen(true);
                            }}
                            data-testid={`button-add-qualification-${student.id}`}
                          >
                            <Plus className="h-4 w-4 mr-1" />
                            Add qualification
                          </Button>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end space-x-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => toggleStatusMutation.mutate({
                            id: student.id,
                            isActive: !student.isActive
                          })}
                          disabled={toggleStatusMutation.isPending}
                          data-testid={`button-toggle-status-${student.id}`}
                          title={student.isActive ? "Mark as inactive" : "Mark as active"}
                        >
                          {student.isActive ? (
                            <XCircle className="h-4 w-4 text-red-500" />
                          ) : (
                            <CheckCircle className="h-4 w-4 text-green-500" />
                          )}
                        </Button>
                        <TransferStudentDialog student={student} />
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setSelectedStudent(student);
                            editForm.reset({
                              firstName: student.firstName,
                              lastName: student.lastName,
                              dateOfBirth: student.dateOfBirth || "",
                              email: student.email || "",
                              phone: student.phone || "",
                              isActive: student.isActive ?? true,
                            });
                            setIsEditDialogOpen(true);
                          }}
                          data-testid={`button-edit-${student.id}`}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => deleteStudentMutation.mutate(student.id)}
                          disabled={deleteStudentMutation.isPending}
                          data-testid={`button-delete-${student.id}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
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

      {/* Edit Student Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Student</DialogTitle>
          </DialogHeader>
          <Form {...editForm}>
            <form 
              onSubmit={editForm.handleSubmit((data) => {
                if (selectedStudent) {
                  updateStudentMutation.mutate({ id: selectedStudent.id, data });
                }
              })} 
              className="space-y-4" 
              data-testid="form-edit-student"
            >
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={editForm.control}
                  name="firstName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>First Name</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="Emma" 
                          {...field} 
                          data-testid="input-edit-first-name"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={editForm.control}
                  name="lastName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Last Name</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="Thompson" 
                          {...field} 
                          data-testid="input-edit-last-name"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={editForm.control}
                name="dateOfBirth"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Date of Birth</FormLabel>
                    <FormControl>
                      <Input 
                        type="date" 
                        {...field} 
                        data-testid="input-edit-date-of-birth"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={editForm.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email (Optional)</FormLabel>
                    <FormControl>
                      <Input 
                        type="email" 
                        placeholder="emma.thompson@example.com" 
                        {...field} 
                        data-testid="input-edit-email"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={editForm.control}
                name="phone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Phone (Optional)</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="07123 456789" 
                        {...field} 
                        data-testid="input-edit-phone"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={editForm.control}
                name="isActive"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                    <div className="space-y-0.5">
                      <FormLabel className="text-base">
                        Student Status
                      </FormLabel>
                      <div className="text-sm text-muted-foreground">
                        Active students can be assigned to exam timetables
                      </div>
                    </div>
                    <FormControl>
                      <Switch
                        checked={field.value}
                        onCheckedChange={field.onChange}
                        data-testid="switch-edit-student-active"
                      />
                    </FormControl>
                  </FormItem>
                )}
              />

              <div className="flex justify-end space-x-2 pt-4">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setIsEditDialogOpen(false)}
                  data-testid="button-cancel-edit-student"
                >
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  disabled={updateStudentMutation.isPending}
                  data-testid="button-update-student"
                >
                  {updateStudentMutation.isPending ? "Updating..." : "Update Student"}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Duplicate Student Confirmation Dialog */}
      <AlertDialog open={showDuplicateDialog} onOpenChange={setShowDuplicateDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center">
              <AlertTriangle className="h-5 w-5 text-orange-500 mr-2" />
              Possible Duplicate Student
            </AlertDialogTitle>
            <AlertDialogDescription>
              A student with the same name and date of birth already exists in your school:
              <div className="mt-4 p-4 bg-orange-50 rounded-lg border border-orange-200">
                <div className="font-medium text-orange-900">
                  {duplicateData?.existingStudent?.firstName} {duplicateData?.existingStudent?.lastName}
                </div>
                <div className="text-sm text-orange-700 mt-1">
                  Student ID: {duplicateData?.existingStudent?.studentId}
                </div>
                <div className="text-sm text-orange-700">
                  Date of Birth: {duplicateData?.existingStudent?.dateOfBirth ? 
                    new Date(duplicateData.existingStudent.dateOfBirth).toLocaleDateString() : 'Not set'}
                </div>
                <div className="text-sm text-orange-700">
                  Email: {duplicateData?.existingStudent?.email || 'Not set'}
                </div>
                <div className="text-sm text-orange-700">
                  Status: {duplicateData?.existingStudent?.isActive ? 'Active' : 'Inactive'}
                </div>
              </div>
              <p className="mt-4">
                Do you want to create this student anyway? This will result in duplicate students in your school.
              </p>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => {
              setShowDuplicateDialog(false);
              setDuplicateData(null);
            }}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDuplicate}
              className="bg-orange-600 hover:bg-orange-700"
            >
              Create Duplicate Student
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
