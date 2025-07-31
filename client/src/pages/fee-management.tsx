import { useState, useMemo } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { GraduationCap, Edit, Plus, ArrowUpDown, ArrowUp, ArrowDown, Filter, X, Check } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/authUtils";

interface Qualification {
  id: string;
  level: string;
  genre: string;
  assessmentType: "exam" | "presentation" | "medal_test" | "rosette";
  baseDuration: number;
  durationPerStudent: number;
  studentQuantityBreakpoint: number;
  maxDuration: number;
  maxStudents: number;
  examFee: number;
  markschemeId?: string;
  isActive: boolean;
}

interface QualificationGradeBoundary {
  id: string;
  qualificationId: string;
  gradeName: string;
  minScore: number;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

type SortField = 'level' | 'genre' | 'baseDuration' | 'studentQuantityBreakpoint' | 'maxDuration' | 'maxStudents' | 'examFee';
type SortDirection = 'asc' | 'desc';

// Grade Boundary Row Component
function GradeBoundaryRow({ 
  boundary, 
  onUpdate, 
  onDelete, 
  isUpdating, 
  isDeleting 
}: {
  boundary: QualificationGradeBoundary;
  onUpdate: (boundary: QualificationGradeBoundary, gradeName: string, minScore: string) => void;
  onDelete: (id: string) => void;
  isUpdating: boolean;
  isDeleting: boolean;
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [editGradeName, setEditGradeName] = useState(boundary.gradeName);
  const [editMinScore, setEditMinScore] = useState(boundary.minScore.toString());

  const handleSave = () => {
    onUpdate(boundary, editGradeName, editMinScore);
    setIsEditing(false);
  };

  const handleCancel = () => {
    setEditGradeName(boundary.gradeName);
    setEditMinScore(boundary.minScore.toString());
    setIsEditing(false);
  };

  if (isEditing) {
    return (
      <div className="flex gap-2 items-center p-2 bg-gray-50 rounded">
        <Input
          value={editGradeName}
          onChange={(e) => setEditGradeName(e.target.value)}
          placeholder="Grade name"
          data-testid={`input-edit-grade-name-${boundary.id}`}
          className="flex-1"
        />
        <Input
          type="number"
          min="0"
          max="100"
          value={editMinScore}
          onChange={(e) => setEditMinScore(e.target.value)}
          placeholder="Min score"
          data-testid={`input-edit-min-score-${boundary.id}`}
          className="w-24"
        />
        <Button 
          size="sm" 
          onClick={handleSave}
          disabled={isUpdating}
          data-testid={`button-save-grade-${boundary.id}`}
        >
          <Check className="h-3 w-3" />
        </Button>
        <Button 
          size="sm" 
          variant="outline" 
          onClick={handleCancel}
          data-testid={`button-cancel-grade-${boundary.id}`}
        >
          <X className="h-3 w-3" />
        </Button>
      </div>
    );
  }

  return (
    <div className="flex gap-2 items-center justify-between p-2 bg-gray-50 rounded">
      <div className="flex gap-4 flex-1">
        <span className="font-medium">{boundary.gradeName}</span>
        <span className="text-sm text-gray-600">{boundary.minScore}% minimum</span>
      </div>
      <div className="flex gap-1">
        <Button 
          size="sm" 
          variant="ghost" 
          onClick={() => setIsEditing(true)}
          data-testid={`button-edit-grade-${boundary.id}`}
        >
          <Edit className="h-3 w-3" />
        </Button>
        <Button 
          size="sm" 
          variant="ghost" 
          onClick={() => onDelete(boundary.id)}
          disabled={isDeleting}
          data-testid={`button-delete-grade-${boundary.id}`}
        >
          <X className="h-3 w-3" />
        </Button>
      </div>
    </div>
  );
}

export default function QualificationManagement() {
  const { toast } = useToast();
  const [editingQualification, setEditingQualification] = useState<Qualification | null>(null);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [sortField, setSortField] = useState<SortField>('level');
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');
  const [searchTerm, setSearchTerm] = useState('');
  const [genreFilter, setGenreFilter] = useState('all');
  const [formKey, setFormKey] = useState(0); // Used to force form re-render
  const [showInlineForm, setShowInlineForm] = useState(false);
  const [inlineFormData, setInlineFormData] = useState({
    level: '',
    genre: '',
    assessmentType: 'exam' as "exam" | "presentation" | "medal_test" | "rosette",
    baseDuration: '',
    studentQuantityBreakpoint: '',
    maxDuration: '',
    maxStudents: '',
    examFee: '',
    markschemeId: ''
  });

  // Grade boundary state
  const [gradeBoundaries, setGradeBoundaries] = useState<QualificationGradeBoundary[]>([]);
  const [newGradeBoundary, setNewGradeBoundary] = useState({ gradeName: '', minScore: '' });

  const { data: qualifications = [], isLoading } = useQuery<Qualification[]>({
    queryKey: ["/api/qualifications"],
    retry: false,
  });

  // Fetch dynamic qualification attributes
  const { data: levels = [] } = useQuery<{id: string; name: string; sortOrder: number}[]>({
    queryKey: ["/api/admin/qualification-levels"],
    retry: false,
  });

  const { data: genres = [] } = useQuery<{id: string; name: string; sortOrder: number}[]>({
    queryKey: ["/api/admin/qualification-genres"],
    retry: false,
  });

  const { data: assessmentTypes = [] } = useQuery<{id: string; name: string; label: string; sortOrder: number}[]>({
    queryKey: ["/api/admin/qualification-assessment-types"],
    retry: false,
  });

  // Fetch markschemes for selection
  const { data: markschemes = [] } = useQuery<{id: string; name: string; description: string; totalMarks: number}[]>({
    queryKey: ["/api/admin/markschemes"],
    retry: false,
  });

  const updateQualificationMutation = useMutation({
    mutationFn: async (data: { 
      id: string; 
      level: string;
      genre: string;
      assessmentType: "exam" | "presentation" | "medal_test" | "rosette";
      baseDuration: number;
      durationPerStudent: number;
      studentQuantityBreakpoint: number;
      maxDuration: number;
      maxStudents: number;
      examFee: number;
      markschemeId?: string;
      isActive: boolean 
    }) => {
      const res = await apiRequest(`/api/qualifications/${data.id}`, "PUT", {
        level: data.level,
        genre: data.genre,
        assessmentType: data.assessmentType,
        baseDuration: data.baseDuration,
        durationPerStudent: data.durationPerStudent,
        studentQuantityBreakpoint: data.studentQuantityBreakpoint,
        maxDuration: data.maxDuration,
        maxStudents: data.maxStudents,
        examFee: data.examFee,
        markschemeId: data.markschemeId,
        isActive: data.isActive,
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/qualifications"] });
      toast({
        title: "Success",
        description: "Qualification updated successfully",
      });
      setIsEditDialogOpen(false);
      setEditingQualification(null);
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
        description: "Failed to update qualification",
        variant: "destructive",
      });
    },
  });

  const createQualificationMutation = useMutation({
    mutationFn: async (data: {
      level: string;
      genre: string;
      assessmentType: "exam" | "presentation" | "medal_test" | "rosette";
      baseDuration: number;
      durationPerStudent: number;
      studentQuantityBreakpoint: number;
      maxDuration: number;
      maxStudents: number;
      examFee: number;
      markschemeId?: string;
      saveAndAddAnother?: boolean;
    }) => {
      const res = await apiRequest("/api/qualifications", "POST", {
        level: data.level,
        genre: data.genre,
        assessmentType: data.assessmentType,
        baseDuration: data.baseDuration,
        durationPerStudent: data.durationPerStudent,
        studentQuantityBreakpoint: data.studentQuantityBreakpoint,
        maxDuration: data.maxDuration,
        maxStudents: data.maxStudents,
        examFee: data.examFee,
        markschemeId: data.markschemeId,
      });
      return { result: res.json(), saveAndAddAnother: data.saveAndAddAnother };
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/qualifications"] });
      toast({
        title: "Success",
        description: "Qualification created successfully",
      });
      
      // Handle inline form reset - keep form open and reset data
      if (showInlineForm) {
        setInlineFormData({
          level: '',
          genre: '',
          assessmentType: 'exam',
          baseDuration: '',
          studentQuantityBreakpoint: '',
          maxDuration: '',
          maxStudents: '',
          examFee: '',
          markschemeId: ''
        });
        // Set focus back to level field after a brief delay
        setTimeout(() => {
          const levelTrigger = document.querySelector('[data-testid="inline-select-level"] button');
          if (levelTrigger) {
            (levelTrigger as HTMLElement).focus();
          }
        }, 100);
      }
      
      if (!data.saveAndAddAnother) {
        setIsCreateDialogOpen(false);
      }
      // Reset form for "Save and Add Another"
      if (data.saveAndAddAnother) {
        const form = document.getElementById('create-qualification-form') as HTMLFormElement;
        if (form) {
          form.reset();
          
          // Reset all input fields to default values
          const baseDurationInput = form.querySelector('[name="baseDuration"]') as HTMLInputElement;
          const durationPerStudentInput = form.querySelector('[name="durationPerStudent"]') as HTMLInputElement;
          const studentQuantityBreakpointInput = form.querySelector('[name="studentQuantityBreakpoint"]') as HTMLInputElement;
          const maxDurationInput = form.querySelector('[name="maxDuration"]') as HTMLInputElement;
          const maxStudentsInput = form.querySelector('[name="maxStudents"]') as HTMLInputElement;
          const examFeeInput = form.querySelector('[name="examFee"]') as HTMLInputElement;
          
          if (baseDurationInput) baseDurationInput.value = "15";
          if (durationPerStudentInput) durationPerStudentInput.value = "5";
          if (studentQuantityBreakpointInput) studentQuantityBreakpointInput.value = "3";
          if (maxDurationInput) maxDurationInput.value = "30";
          if (maxStudentsInput) maxStudentsInput.value = "4";
          if (examFeeInput) examFeeInput.value = "";
          
          // Reset hidden inputs for select dropdowns
          const levelHidden = document.getElementById('level-hidden') as HTMLInputElement;
          const genreHidden = document.getElementById('genre-hidden') as HTMLInputElement;
          const assessmentTypeHidden = document.getElementById('assessmentType-hidden') as HTMLInputElement;
          
          if (levelHidden) levelHidden.value = "";
          if (genreHidden) genreHidden.value = "";
          if (assessmentTypeHidden) assessmentTypeHidden.value = "";
          
          // Force re-render of form components by updating formKey
          setFormKey(prev => prev + 1);
        }
      }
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
        description: "Failed to create qualification",
        variant: "destructive",
      });
    },
  });

  // Grade boundary mutations
  const createGradeBoundaryMutation = useMutation({
    mutationFn: async (data: { qualificationId: string; gradeName: string; minScore: number; sortOrder: number }) => {
      const res = await apiRequest(`/api/qualifications/${data.qualificationId}/grade-boundaries`, "POST", {
        gradeName: data.gradeName,
        minScore: data.minScore,
        sortOrder: data.sortOrder,
      });
      return res.json();
    },
    onSuccess: () => {
      if (editingQualification) {
        fetchGradeBoundaries(editingQualification.id);
      }
      toast({
        title: "Success",
        description: "Grade boundary created successfully",
      });
      setNewGradeBoundary({ gradeName: '', minScore: '' });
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
        description: "Failed to create grade boundary",
        variant: "destructive",
      });
    },
  });

  const updateGradeBoundaryMutation = useMutation({
    mutationFn: async (data: { id: string; gradeName: string; minScore: number }) => {
      const res = await apiRequest(`/api/qualification-grade-boundaries/${data.id}`, "PUT", {
        gradeName: data.gradeName,
        minScore: data.minScore,
      });
      return res.json();
    },
    onSuccess: () => {
      if (editingQualification) {
        fetchGradeBoundaries(editingQualification.id);
      }
      toast({
        title: "Success",
        description: "Grade boundary updated successfully",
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
        description: "Failed to update grade boundary",
        variant: "destructive",
      });
    },
  });

  const deleteGradeBoundaryMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiRequest(`/api/qualification-grade-boundaries/${id}`, "DELETE");
      return res.json();
    },
    onSuccess: () => {
      if (editingQualification) {
        fetchGradeBoundaries(editingQualification.id);
      }
      toast({
        title: "Success",
        description: "Grade boundary deleted successfully",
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
        description: "Failed to delete grade boundary",
        variant: "destructive",
      });
    },
  });

  // Function to fetch grade boundaries for a qualification
  const fetchGradeBoundaries = async (qualificationId: string) => {
    try {
      const res = await apiRequest(`/api/qualifications/${qualificationId}/grade-boundaries`);
      const boundaries = await res.json();
      setGradeBoundaries(boundaries);
    } catch (error) {
      console.error("Failed to fetch grade boundaries:", error);
      setGradeBoundaries([]);
    }
  };

  // Handle adding new grade boundary
  const handleAddGradeBoundary = () => {
    if (!editingQualification || !newGradeBoundary.gradeName.trim() || !newGradeBoundary.minScore.trim()) {
      toast({
        title: "Error",
        description: "Please enter both grade name and minimum score",
        variant: "destructive",
      });
      return;
    }

    const minScore = parseInt(newGradeBoundary.minScore);
    if (isNaN(minScore) || minScore < 0 || minScore > 100) {
      toast({
        title: "Error",
        description: "Minimum score must be a number between 0 and 100",
        variant: "destructive",
      });
      return;
    }

    const sortOrder = gradeBoundaries.length;
    createGradeBoundaryMutation.mutate({
      qualificationId: editingQualification.id,
      gradeName: newGradeBoundary.gradeName.trim(),
      minScore,
      sortOrder,
    });
  };

  // Handle updating grade boundary
  const handleUpdateGradeBoundary = (boundary: QualificationGradeBoundary, newGradeName: string, newMinScore: string) => {
    const minScore = parseInt(newMinScore);
    if (isNaN(minScore) || minScore < 0 || minScore > 100) {
      toast({
        title: "Error",
        description: "Minimum score must be a number between 0 and 100",
        variant: "destructive",
      });
      return;
    }

    updateGradeBoundaryMutation.mutate({
      id: boundary.id,
      gradeName: newGradeName.trim(),
      minScore,
    });
  };

  // Handle deleting grade boundary
  const handleDeleteGradeBoundary = (id: string) => {
    deleteGradeBoundaryMutation.mutate(id);
  };

  const formatCurrency = (cents: number) => {
    return new Intl.NumberFormat("en-GB", {
      style: "currency",
      currency: "GBP",
    }).format(cents / 100);
  };

  // Get unique genres for filter
  const existingGenres = useMemo(() => {
    const uniqueGenres = Array.from(new Set(qualifications.map(q => q.genre)));
    return uniqueGenres.sort();
  }, [qualifications]);

  // Handle sorting
  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  // Get sort icon for column headers
  const getSortIcon = (field: SortField) => {
    if (sortField !== field) {
      return <ArrowUpDown className="h-4 w-4 ml-1 text-gray-400" />;
    }
    return sortDirection === 'asc' 
      ? <ArrowUp className="h-4 w-4 ml-1 text-blue-600" />
      : <ArrowDown className="h-4 w-4 ml-1 text-blue-600" />;
  };

  // Filter and sort qualifications
  const filteredAndSortedQualifications = useMemo(() => {
    let filtered = qualifications;

    // Apply search filter
    if (searchTerm) {
      filtered = filtered.filter(q => 
        q.level.toLowerCase().includes(searchTerm.toLowerCase()) ||
        q.genre.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Apply genre filter
    if (genreFilter !== 'all') {
      filtered = filtered.filter(q => q.genre === genreFilter);
    }

    // Apply sorting
    return filtered.sort((a, b) => {
      let aValue = a[sortField];
      let bValue = b[sortField];

      // Handle string sorting
      if (typeof aValue === 'string') {
        aValue = aValue.toLowerCase();
        bValue = (bValue as string).toLowerCase();
      }

      if (sortDirection === 'asc') {
        return aValue < bValue ? -1 : aValue > bValue ? 1 : 0;
      } else {
        return aValue > bValue ? -1 : aValue < bValue ? 1 : 0;
      }
    });
  }, [qualifications, searchTerm, genreFilter, sortField, sortDirection]);

  const handleEditQualification = (qualification: Qualification) => {
    setEditingQualification(qualification);
    setIsEditDialogOpen(true);
    // Fetch grade boundaries for this qualification
    fetchGradeBoundaries(qualification.id);
  };

  const handleCreateQualification = (event: React.FormEvent<HTMLFormElement>, saveAndAddAnother = false) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    
    const assessmentTypeValue = formData.get("assessmentType") || 
      (document.getElementById('assessmentType-hidden') as HTMLInputElement)?.value;
    
    createQualificationMutation.mutate({
      level: formData.get("level") as string,
      genre: formData.get("genre") as string,
      assessmentType: assessmentTypeValue as "exam" | "presentation" | "medal_test" | "rosette",
      baseDuration: parseInt(formData.get("baseDuration") as string),
      durationPerStudent: parseInt(formData.get("durationPerStudent") as string),
      studentQuantityBreakpoint: parseInt(formData.get("studentQuantityBreakpoint") as string),
      maxDuration: parseInt(formData.get("maxDuration") as string),
      maxStudents: parseInt(formData.get("maxStudents") as string),
      examFee: Math.round(parseFloat(formData.get("examFee") as string) * 100),
      markschemeId: formData.get("markschemeId") as string || undefined,
      saveAndAddAnother,
    });
  };

  return (
    <div className="p-6 space-y-6" data-testid="qualification-management">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900" data-testid="text-qualification-management-title">
            <GraduationCap className="inline-block h-8 w-8 mr-3 text-blue-600" />
            Qualification Management
          </h1>
          <p className="text-gray-600 mt-1">Manage dance qualifications, fees, and examination settings</p>
        </div>
        <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button data-testid="button-add-qualification">
              <Plus className="h-4 w-4 mr-2" />
              Add Qualification
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Create New Qualification</DialogTitle>
              <p className="text-sm text-muted-foreground">
                Add a new dance qualification with assessment details and pricing
              </p>
            </DialogHeader>
            <div className="max-h-[70vh] overflow-y-auto pr-2">
              <form id="create-qualification-form" onSubmit={handleCreateQualification} className="space-y-6">
              <input type="hidden" name="assessmentType" id="assessmentType-hidden" />
              
              {/* Basic Information */}
              <div className="space-y-4">
                <h4 className="text-sm font-medium text-gray-900">Basic Information</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="level">Level</Label>
                  <Select name="level" required key={`level-${formKey}`}>
                    <SelectTrigger data-testid="select-level">
                      <SelectValue placeholder="Select level" />
                    </SelectTrigger>
                    <SelectContent>
                      {levels
                        .filter(level => (level as any).isActive !== false)
                        .sort((a, b) => a.sortOrder - b.sortOrder)
                        .map((level) => (
                          <SelectItem key={level.id} value={level.name}>
                            {level.name}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                  </div>
                  <div>
                    <Label htmlFor="genre">Genre</Label>
                  <Select name="genre" required key={`genre-${formKey}`}>
                    <SelectTrigger data-testid="select-genre">
                      <SelectValue placeholder="Select genre" />
                    </SelectTrigger>
                    <SelectContent>
                      {genres
                        .filter(genre => (genre as any).isActive !== false)
                        .sort((a, b) => a.sortOrder - b.sortOrder)
                        .map((genre) => (
                          <SelectItem key={genre.id} value={genre.name}>
                            {genre.name}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                  </div>
                </div>
                <div>
                  <Label htmlFor="assessmentType">Assessment Type</Label>
                  <Select 
                  name="assessmentType" 
                  required
                  key={`assessmentType-${formKey}`}
                  onValueChange={(value) => {
                    const hiddenInput = document.getElementById('assessmentType-hidden') as HTMLInputElement;
                    if (hiddenInput) hiddenInput.value = value;
                  }}
                >
                  <SelectTrigger data-testid="select-assessment-type">
                    <SelectValue placeholder="Select assessment type" />
                  </SelectTrigger>
                  <SelectContent>
                    {assessmentTypes
                      .filter(type => (type as any).isActive !== false)
                      .sort((a, b) => a.sortOrder - b.sortOrder)
                      .map((type) => (
                        <SelectItem key={type.id} value={type.name}>
                          {type.label}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
                </div>
                <div>
                  <Label htmlFor="markscheme">Markscheme (Optional)</Label>
                  <Select name="markschemeId" key={`markscheme-${formKey}`}>
                    <SelectTrigger data-testid="select-markscheme">
                      <SelectValue placeholder="Select markscheme (optional)" />
                    </SelectTrigger>
                    <SelectContent>
                      {markschemes.map((markscheme) => (
                        <SelectItem key={markscheme.id} value={markscheme.id}>
                          {markscheme.name} ({markscheme.totalMarks} marks)
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Timing & Capacity */}
              <div className="space-y-4">
                <h4 className="text-sm font-medium text-gray-900">Timing & Capacity</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="baseDuration">Base Duration (minutes)</Label>
                    <Input
                      id="baseDuration"
                      name="baseDuration"
                      type="number"
                      defaultValue="15"
                      required
                      key={`baseDuration-${formKey}`}
                      data-testid="input-base-duration"
                    />
                    <p className="text-xs text-gray-500 mt-1">Duration when student count ≤ breakpoint</p>
                  </div>
                  <div>
                    <Label htmlFor="studentQuantityBreakpoint">Student Quantity Breakpoint</Label>
                    <Input
                      id="studentQuantityBreakpoint"
                      name="studentQuantityBreakpoint"
                      type="number"
                      defaultValue="3"
                      required
                      data-testid="input-student-quantity-breakpoint"
                    />
                    <p className="text-xs text-gray-500 mt-1">Threshold for switching to max duration</p>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <Label htmlFor="maxDuration">Max Duration (minutes)</Label>
                    <Input
                      id="maxDuration"
                      name="maxDuration"
                      type="number"
                      defaultValue="30"
                      required
                      data-testid="input-max-duration"
                    />
                    <p className="text-xs text-gray-500 mt-1">Duration when student count &gt; breakpoint</p>
                  </div>
                  <div>
                    <Label htmlFor="durationPerStudent">Per Student (minutes)</Label>
                    <Input
                      id="durationPerStudent"
                      name="durationPerStudent"
                      type="number"
                      defaultValue="5"
                      required
                      data-testid="input-duration-per-student"
                    />
                    <p className="text-xs text-gray-500 mt-1">Legacy field (kept for compatibility)</p>
                  </div>
                  <div>
                    <Label htmlFor="maxStudents">Max Students</Label>
                    <Input
                      id="maxStudents"
                      name="maxStudents"
                      type="number"
                      defaultValue="4"
                      required
                      data-testid="input-max-students"
                    />
                  </div>
                </div>
                <div className="text-xs text-gray-500 bg-blue-50 p-3 rounded-md">
                  <strong>New Duration System:</strong>
                  <br />
                  • If student count ≤ breakpoint: Use <strong>Base Duration</strong>
                  <br />
                  • If student count &gt; breakpoint: Use <strong>Max Duration</strong>
                  <br />
                  <strong>Example:</strong> Breakpoint = 3, Base = 15 min, Max = 30 min
                  <br />
                  → 1-3 students = 15 min, 4+ students = 30 min
                </div>
              </div>

              {/* Pricing */}
              <div className="space-y-4">
                <h4 className="text-sm font-medium text-gray-900">Pricing</h4>
                <div className="w-full max-w-xs">
                  <Label htmlFor="examFee">Exam Fee</Label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-sm text-gray-500">
                      £
                    </span>
                    <Input
                      id="examFee"
                      name="examFee"
                      type="number"
                      step="0.01"
                      placeholder="35.00"
                      required
                      key={`examFee-${formKey}`}
                      data-testid="input-exam-fee"
                      className="pl-8"
                    />
                  </div>
                </div>
              </div>
            </form>
            </div>
            {/* Actions - Fixed at bottom */}
            <div className="flex justify-between pt-4 border-t mt-4 bg-white sticky bottom-0">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsCreateDialogOpen(false)}
                disabled={createQualificationMutation.isPending}
              >
                Cancel
              </Button>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={(e) => {
                    const form = document.getElementById('create-qualification-form') as HTMLFormElement;
                    if (form) {
                      const formData = new FormData(form);
                      const assessmentTypeValue = formData.get("assessmentType") || 
                        (document.getElementById('assessmentType-hidden') as HTMLInputElement)?.value;
                      
                      createQualificationMutation.mutate({
                        level: formData.get("level") as string,
                        genre: formData.get("genre") as string,
                        assessmentType: assessmentTypeValue as "exam" | "presentation" | "medal_test" | "rosette",
                        baseDuration: parseInt(formData.get("baseDuration") as string),
                        durationPerStudent: parseInt(formData.get("durationPerStudent") as string),
                        studentQuantityBreakpoint: parseInt(formData.get("studentQuantityBreakpoint") as string),
                        maxDuration: parseInt(formData.get("maxDuration") as string),
                        maxStudents: parseInt(formData.get("maxStudents") as string),
                        examFee: Math.round(parseFloat(formData.get("examFee") as string) * 100),
                        markschemeId: formData.get("markschemeId") as string || undefined,
                        saveAndAddAnother: true,
                      });
                    }
                  }}
                  disabled={createQualificationMutation.isPending}
                  data-testid="button-save-and-add-another"
                >
                  {createQualificationMutation.isPending ? "Saving..." : "Save & Add Another"}
                </Button>
                <Button
                  type="submit"
                  form="create-qualification-form"
                  disabled={createQualificationMutation.isPending}
                  data-testid="button-create-qualification"
                >
                  {createQualificationMutation.isPending ? "Creating..." : "Create Qualification"}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Filter className="h-5 w-5 mr-2" />
            Filters
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="search">Search Qualifications</Label>
              <Input
                id="search"
                placeholder="Search by level or genre..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                data-testid="input-search"
              />
            </div>
            <div>
              <Label htmlFor="genre-filter">Filter by Genre</Label>
              <select
                id="genre-filter"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                value={genreFilter}
                onChange={(e) => setGenreFilter(e.target.value)}
                data-testid="select-genre-filter"
              >
                <option value="all">All Genres</option>
                {existingGenres.map((genre) => (
                  <option key={genre} value={genre}>
                    {genre}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Qualifications ({filteredAndSortedQualifications.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8">Loading qualifications...</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>
                    <button
                      className="flex items-center hover:text-blue-600 transition-colors"
                      onClick={() => handleSort('level')}
                      data-testid="sort-level"
                    >
                      Level
                      {getSortIcon('level')}
                    </button>
                  </TableHead>
                  <TableHead>
                    <button
                      className="flex items-center hover:text-blue-600 transition-colors"
                      onClick={() => handleSort('genre')}
                      data-testid="sort-genre"
                    >
                      Genre
                      {getSortIcon('genre')}
                    </button>
                  </TableHead>
                  <TableHead>Assessment Type</TableHead>
                  <TableHead>
                    <button
                      className="flex items-center hover:text-blue-600 transition-colors"
                      onClick={() => handleSort('baseDuration')}
                      data-testid="sort-duration"
                    >
                      Base Duration
                      {getSortIcon('baseDuration')}
                    </button>
                  </TableHead>
                  <TableHead>
                    <button
                      className="flex items-center hover:text-blue-600 transition-colors"
                      onClick={() => handleSort('studentQuantityBreakpoint')}
                      data-testid="sort-breakpoint"
                    >
                      Breakpoint
                      {getSortIcon('studentQuantityBreakpoint')}
                    </button>
                  </TableHead>
                  <TableHead>
                    <button
                      className="flex items-center hover:text-blue-600 transition-colors"
                      onClick={() => handleSort('maxDuration')}
                      data-testid="sort-max-duration"
                    >
                      Max Duration
                      {getSortIcon('maxDuration')}
                    </button>
                  </TableHead>
                  <TableHead>
                    <button
                      className="flex items-center hover:text-blue-600 transition-colors"
                      onClick={() => handleSort('maxStudents')}
                      data-testid="sort-max-students"
                    >
                      Max Students
                      {getSortIcon('maxStudents')}
                    </button>
                  </TableHead>
                  <TableHead>
                    <button
                      className="flex items-center hover:text-blue-600 transition-colors"
                      onClick={() => handleSort('examFee')}
                      data-testid="sort-exam-fee"
                    >
                      Exam Fee
                      {getSortIcon('examFee')}
                    </button>
                  </TableHead>
                  <TableHead>Markscheme</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {/* Inline Entry Row */}
                {showInlineForm ? (
                  <TableRow className="bg-blue-50 border-blue-200" data-testid="inline-entry-row">
                    <TableCell>
                      <Select
                        value={inlineFormData.level}
                        onValueChange={(value) => setInlineFormData(prev => ({ ...prev, level: value }))}
                      >
                        <SelectTrigger className="h-8 text-sm" data-testid="inline-select-level">
                          <SelectValue placeholder="Level" />
                        </SelectTrigger>
                        <SelectContent>
                          {levels.map((level) => (
                            <SelectItem key={level.id} value={level.name}>
                              {level.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell>
                      <Select
                        value={inlineFormData.genre}
                        onValueChange={(value) => setInlineFormData(prev => ({ ...prev, genre: value }))}
                      >
                        <SelectTrigger className="h-8 text-sm" data-testid="inline-select-genre">
                          <SelectValue placeholder="Genre" />
                        </SelectTrigger>
                        <SelectContent>
                          {genres.map((genre) => (
                            <SelectItem key={genre.id} value={genre.name}>
                              {genre.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell>
                      <Select
                        value={inlineFormData.assessmentType}
                        onValueChange={(value) => setInlineFormData(prev => ({ ...prev, assessmentType: value as "exam" | "presentation" | "medal_test" | "rosette" }))}
                      >
                        <SelectTrigger className="h-8 text-sm" data-testid="inline-select-assessment">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {assessmentTypes.map((type) => (
                            <SelectItem key={type.id} value={type.name}>
                              {type.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell>
                      <Input
                        type="number"
                        placeholder="Base min"
                        value={inlineFormData.baseDuration}
                        onChange={(e) => setInlineFormData(prev => ({ ...prev, baseDuration: e.target.value }))}
                        className="h-8 text-sm"
                        data-testid="inline-input-base-duration"
                      />
                    </TableCell>
                    <TableCell>
                      <Input
                        type="number"
                        placeholder="Breakpoint"
                        value={inlineFormData.studentQuantityBreakpoint}
                        onChange={(e) => setInlineFormData(prev => ({ ...prev, studentQuantityBreakpoint: e.target.value }))}
                        className="h-8 text-sm"
                        data-testid="inline-input-breakpoint"
                      />
                    </TableCell>
                    <TableCell>
                      <Input
                        type="number"
                        placeholder="Max min"
                        value={inlineFormData.maxDuration}
                        onChange={(e) => setInlineFormData(prev => ({ ...prev, maxDuration: e.target.value }))}
                        className="h-8 text-sm"
                        data-testid="inline-input-max-duration"
                      />
                    </TableCell>
                    <TableCell>
                      <Input
                        type="number"
                        placeholder="Max"
                        value={inlineFormData.maxStudents}
                        onChange={(e) => setInlineFormData(prev => ({ ...prev, maxStudents: e.target.value }))}
                        className="h-8 text-sm"
                        data-testid="inline-input-max-students"
                      />
                    </TableCell>
                    <TableCell>
                      <div className="relative">
                        <span className="absolute left-2 top-1/2 transform -translate-y-1/2 text-xs text-gray-500">
                          £
                        </span>
                        <Input
                          type="number"
                          step="0.01"
                          placeholder="Fee"
                          value={inlineFormData.examFee}
                          onChange={(e) => setInlineFormData(prev => ({ ...prev, examFee: e.target.value }))}
                          className="h-8 text-sm pl-6"
                          data-testid="inline-input-exam-fee"
                        />
                      </div>
                    </TableCell>
                    <TableCell>
                      <Select
                        value={inlineFormData.markschemeId}
                        onValueChange={(value) => setInlineFormData(prev => ({ ...prev, markschemeId: value }))}
                      >
                        <SelectTrigger className="h-8 text-sm" data-testid="inline-select-markscheme">
                          <SelectValue placeholder="Optional" />
                        </SelectTrigger>
                        <SelectContent>
                          {markschemes.map((markscheme) => (
                            <SelectItem key={markscheme.id} value={markscheme.id}>
                              {markscheme.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell>
                      <Badge variant="default" className="text-xs">
                        Active
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        <Button
                          size="sm"
                          variant="default"
                          onClick={() => {
                            const isValid = inlineFormData.level && inlineFormData.genre && 
                              inlineFormData.baseDuration && inlineFormData.studentQuantityBreakpoint && 
                              inlineFormData.maxDuration && inlineFormData.maxStudents && 
                              inlineFormData.examFee;
                            
                            if (!isValid) {
                              toast({
                                title: "Validation Error",
                                description: "Please fill in all required fields",
                                variant: "destructive",
                              });
                              return;
                            }

                            createQualificationMutation.mutate({
                              level: inlineFormData.level,
                              genre: inlineFormData.genre,
                              assessmentType: inlineFormData.assessmentType,
                              baseDuration: parseInt(inlineFormData.baseDuration),
                              durationPerStudent: 0, // Legacy field
                              studentQuantityBreakpoint: parseInt(inlineFormData.studentQuantityBreakpoint),
                              maxDuration: parseInt(inlineFormData.maxDuration),
                              maxStudents: parseInt(inlineFormData.maxStudents),
                              examFee: Math.round(parseFloat(inlineFormData.examFee) * 100),
                              markschemeId: inlineFormData.markschemeId || undefined,
                              saveAndAddAnother: false,
                            });
                          }}
                          disabled={createQualificationMutation.isPending}
                          className="h-7 px-2 text-xs"
                          data-testid="inline-button-save"
                        >
                          ✓
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setShowInlineForm(false);
                            setInlineFormData({
                              level: '',
                              genre: '',
                              assessmentType: 'exam',
                              baseDuration: '',
                              studentQuantityBreakpoint: '',
                              maxDuration: '',
                              maxStudents: '',
                              examFee: '',
                              markschemeId: ''
                            });
                          }}
                          className="h-7 px-2 text-xs"
                          data-testid="inline-button-cancel"
                        >
                          ✕
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  <TableRow className="bg-gray-50 hover:bg-gray-100 cursor-pointer border-dashed" data-testid="add-entry-row">
                    <TableCell colSpan={11} className="text-center py-4">
                      <Button
                        variant="ghost"
                        onClick={() => setShowInlineForm(true)}
                        className="text-sm text-gray-600 hover:text-blue-600"
                        data-testid="button-show-inline-form"
                      >
                        <Plus className="h-4 w-4 mr-2" />
                        Click to add new qualification
                      </Button>
                    </TableCell>
                  </TableRow>
                )}
                
                {filteredAndSortedQualifications.map((qualification) => (
                  <TableRow key={qualification.id} data-testid={`qualification-row-${qualification.id}`}>
                    <TableCell className="font-medium">{qualification.level}</TableCell>
                    <TableCell>{qualification.genre}</TableCell>
                    <TableCell>
                      <Badge variant="outline">
                        {qualification.assessmentType?.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase()) || 'N/A'}
                      </Badge>
                    </TableCell>
                    <TableCell>{qualification.baseDuration} min</TableCell>
                    <TableCell>{qualification.studentQuantityBreakpoint}</TableCell>
                    <TableCell>{qualification.maxDuration} min</TableCell>
                    <TableCell>{qualification.maxStudents}</TableCell>
                    <TableCell className="font-mono">
                      {formatCurrency(qualification.examFee)}
                    </TableCell>
                    <TableCell>
                      {qualification.markschemeId ? (
                        <div className="text-sm">
                          {markschemes.find(m => m.id === qualification.markschemeId)?.name || 'Unknown'}
                        </div>
                      ) : (
                        <div className="text-sm text-gray-500">None</div>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant={qualification.isActive ? "default" : "secondary"}>
                        {qualification.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleEditQualification(qualification)}
                        data-testid={`button-edit-${qualification.id}`}
                      >
                        <Edit className="h-3 w-3 mr-1" />
                        Edit
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Edit Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              Edit Qualification: {editingQualification?.level} {editingQualification?.genre}
            </DialogTitle>
          </DialogHeader>
          {editingQualification && (
            <div className="space-y-6">
              <form id="edit-qualification-form" className="space-y-6">
                {/* Basic Details */}
                <div className="space-y-4">
                  <h4 className="text-sm font-medium text-gray-900">Basic Details</h4>
                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <Label htmlFor="editLevel">Level</Label>
                      <Select 
                        name="level" 
                        defaultValue={editingQualification.level}
                        onValueChange={(value) => {
                          const hiddenInput = document.getElementById('editLevel-hidden') as HTMLInputElement;
                          if (hiddenInput) hiddenInput.value = value;
                        }}
                      >
                        <SelectTrigger data-testid="select-edit-level">
                          <SelectValue placeholder="Select level" />
                        </SelectTrigger>
                        <SelectContent>
                          {levels
                            .filter(level => (level as any).isActive !== false)
                            .sort((a, b) => a.sortOrder - b.sortOrder)
                            .map((level) => (
                              <SelectItem key={level.id} value={level.name}>
                                {level.name}
                              </SelectItem>
                            ))}
                        </SelectContent>
                      </Select>
                      <input type="hidden" id="editLevel-hidden" name="level" defaultValue={editingQualification.level} />
                    </div>
                    <div>
                      <Label htmlFor="editGenre">Genre</Label>
                      <Select 
                        name="genre" 
                        defaultValue={editingQualification.genre}
                        onValueChange={(value) => {
                          const hiddenInput = document.getElementById('editGenre-hidden') as HTMLInputElement;
                          if (hiddenInput) hiddenInput.value = value;
                        }}
                      >
                        <SelectTrigger data-testid="select-edit-genre">
                          <SelectValue placeholder="Select genre" />
                        </SelectTrigger>
                        <SelectContent>
                          {genres
                            .filter(genre => (genre as any).isActive !== false)
                            .sort((a, b) => a.sortOrder - b.sortOrder)
                            .map((genre) => (
                              <SelectItem key={genre.id} value={genre.name}>
                                {genre.name}
                              </SelectItem>
                            ))}
                        </SelectContent>
                      </Select>
                      <input type="hidden" id="editGenre-hidden" name="genre" defaultValue={editingQualification.genre} />
                    </div>
                    <div>
                      <Label htmlFor="editAssessmentType">Assessment Type</Label>
                      <Select 
                        name="assessmentType" 
                        defaultValue={editingQualification.assessmentType}
                        onValueChange={(value) => {
                          const hiddenInput = document.getElementById('editAssessmentType-hidden') as HTMLInputElement;
                          if (hiddenInput) hiddenInput.value = value;
                        }}
                      >
                        <SelectTrigger data-testid="select-edit-assessment-type">
                          <SelectValue placeholder="Select assessment type" />
                        </SelectTrigger>
                        <SelectContent>
                          {assessmentTypes
                            .filter(type => (type as any).isActive !== false)
                            .sort((a, b) => a.sortOrder - b.sortOrder)
                            .map((type) => (
                              <SelectItem key={type.id} value={type.name}>
                                {type.label}
                              </SelectItem>
                            ))}
                        </SelectContent>
                      </Select>
                      <input type="hidden" id="editAssessmentType-hidden" name="assessmentType" defaultValue={editingQualification.assessmentType} />
                    </div>
                  </div>
                  
                  {/* Markscheme Selection */}
                  <div>
                    <Label htmlFor="editMarkscheme">Markscheme (Optional)</Label>
                    <Select 
                      name="markschemeId" 
                      defaultValue={editingQualification.markschemeId || "none"}
                      onValueChange={(value) => {
                        const hiddenInput = document.getElementById('editMarkschemeId-hidden') as HTMLInputElement;
                        if (hiddenInput) hiddenInput.value = value;
                      }}
                    >
                      <SelectTrigger data-testid="select-edit-markscheme">
                        <SelectValue placeholder="Select markscheme (optional)" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">No markscheme</SelectItem>
                        {markschemes
                          .filter(markscheme => markscheme.isActive !== false)
                          .map((markscheme) => (
                            <SelectItem key={markscheme.id} value={markscheme.id}>
                              {markscheme.name} ({markscheme.totalMarks} marks)
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                    <input type="hidden" id="editMarkschemeId-hidden" name="markschemeId" defaultValue={editingQualification.markschemeId || "none"} />
                  </div>
                </div>

                {/* Timing & Capacity */}
                <div className="space-y-4">
                  <h4 className="text-sm font-medium text-gray-900">Timing & Capacity</h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="editBaseDuration">Base Duration (minutes)</Label>
                      <Input
                        id="editBaseDuration"
                        name="baseDuration"
                        type="number"
                        defaultValue={editingQualification.baseDuration}
                        required
                        data-testid="input-edit-base-duration"
                      />
                      <p className="text-xs text-gray-500 mt-1">Duration when student count ≤ breakpoint</p>
                    </div>
                    <div>
                      <Label htmlFor="editStudentQuantityBreakpoint">Student Quantity Breakpoint</Label>
                      <Input
                        id="editStudentQuantityBreakpoint"
                        name="studentQuantityBreakpoint"
                        type="number"
                        defaultValue={editingQualification.studentQuantityBreakpoint}
                        required
                        data-testid="input-edit-student-quantity-breakpoint"
                      />
                      <p className="text-xs text-gray-500 mt-1">Threshold for switching to max duration</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <Label htmlFor="editMaxDuration">Max Duration (minutes)</Label>
                      <Input
                        id="editMaxDuration"
                        name="maxDuration"
                        type="number"
                        defaultValue={editingQualification.maxDuration}
                        required
                        data-testid="input-edit-max-duration"
                      />
                      <p className="text-xs text-gray-500 mt-1">Duration when student count &gt; breakpoint</p>
                    </div>
                    <div>
                      <Label htmlFor="editDurationPerStudent">Per Student (minutes)</Label>
                      <Input
                        id="editDurationPerStudent"
                        name="durationPerStudent"
                        type="number"
                        defaultValue={editingQualification.durationPerStudent}
                        required
                        data-testid="input-edit-duration-per-student"
                      />
                      <p className="text-xs text-gray-500 mt-1">Legacy field (kept for compatibility)</p>
                    </div>
                    <div>
                      <Label htmlFor="editMaxStudents">Max Students</Label>
                      <Input
                        id="editMaxStudents"
                        name="maxStudents"
                        type="number"
                        defaultValue={editingQualification.maxStudents}
                        required
                        data-testid="input-edit-max-students"
                      />
                    </div>
                  </div>
                  <div className="text-xs text-gray-500 bg-blue-50 p-3 rounded-md">
                    <strong>Duration System:</strong>
                    <br />
                    • If student count ≤ breakpoint: Use <strong>Base Duration</strong>
                    <br />
                    • If student count &gt; breakpoint: Use <strong>Max Duration</strong>
                  </div>
                </div>

                {/* Pricing & Status */}
                <div className="space-y-4">
                  <h4 className="text-sm font-medium text-gray-900">Pricing & Status</h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="editExamFee">Exam Fee</Label>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-sm text-gray-500">
                          £
                        </span>
                        <Input
                          id="editExamFee"
                          name="examFee"
                          type="number"
                          step="0.01"
                          defaultValue={(editingQualification.examFee / 100).toFixed(2)}
                          required
                          data-testid="input-edit-exam-fee"
                          className="pl-8"
                        />
                      </div>
                    </div>
                    <div className="flex items-end">
                      <div className="flex items-center space-x-2">
                        <Switch
                          id="editIsActive"
                          name="isActive"
                          defaultChecked={editingQualification.isActive}
                          data-testid="switch-edit-is-active"
                          onCheckedChange={(checked) => {
                            const hiddenInput = document.getElementById('editIsActive-hidden') as HTMLInputElement;
                            if (hiddenInput) hiddenInput.value = checked.toString();
                          }}
                        />
                        <Label htmlFor="editIsActive">Active</Label>
                        <input 
                          type="hidden" 
                          id="editIsActive-hidden" 
                          name="isActive" 
                          defaultValue={editingQualification.isActive.toString()} 
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </form>

              {/* Grade Boundaries Section */}
              <div className="space-y-4 border-t pt-6">
                <h4 className="text-sm font-medium text-gray-900">Grade Boundaries</h4>
                <div className="space-y-3">
                  {/* Existing Grade Boundaries */}
                  {gradeBoundaries.length > 0 && (
                    <div className="space-y-2">
                      {gradeBoundaries
                        .sort((a, b) => b.minScore - a.minScore) // Sort by score descending
                        .map((boundary, index) => (
                          <GradeBoundaryRow 
                            key={boundary.id} 
                            boundary={boundary}
                            onUpdate={handleUpdateGradeBoundary}
                            onDelete={handleDeleteGradeBoundary}
                            isUpdating={updateGradeBoundaryMutation.isPending}
                            isDeleting={deleteGradeBoundaryMutation.isPending}
                          />
                        ))}
                    </div>
                  )}
                  
                  {/* Add New Grade Boundary */}
                  <div className="flex gap-2 items-end">
                    <div className="flex-1">
                      <Label htmlFor="newGradeName">Grade Name</Label>
                      <Input
                        id="newGradeName"
                        placeholder="e.g., Pass, Merit, Distinction"
                        value={newGradeBoundary.gradeName}
                        onChange={(e) => setNewGradeBoundary(prev => ({ ...prev, gradeName: e.target.value }))}
                        data-testid="input-new-grade-name"
                      />
                    </div>
                    <div className="flex-1">
                      <Label htmlFor="newGradeMinScore">Minimum Score</Label>
                      <Input
                        id="newGradeMinScore"
                        type="number"
                        min="0"
                        max="100"
                        placeholder="0-100"
                        value={newGradeBoundary.minScore}
                        onChange={(e) => setNewGradeBoundary(prev => ({ ...prev, minScore: e.target.value }))}
                        data-testid="input-new-grade-min-score"
                      />
                    </div>
                    <Button
                      onClick={handleAddGradeBoundary}
                      disabled={createGradeBoundaryMutation.isPending}
                      data-testid="button-add-grade-boundary"
                    >
                      <Plus className="h-4 w-4 mr-1" />
                      Add
                    </Button>
                  </div>
                  
                  {gradeBoundaries.length === 0 && (
                    <p className="text-sm text-gray-500 italic">No grade boundaries defined yet</p>
                  )}
                </div>
              </div>
              
              {/* Actions */}
              <div className="flex justify-end gap-2 pt-4 border-t">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsEditDialogOpen(false)}
                  disabled={updateQualificationMutation.isPending}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  onClick={(e) => {
                    const form = document.getElementById('edit-qualification-form') as HTMLFormElement;
                    if (form) {
                      const formData = new FormData(form);
                      const levelValue = formData.get("level") || 
                        (document.getElementById('editLevel-hidden') as HTMLInputElement)?.value;
                      const genreValue = formData.get("genre") || 
                        (document.getElementById('editGenre-hidden') as HTMLInputElement)?.value;
                      const assessmentTypeValue = formData.get("assessmentType") || 
                        (document.getElementById('editAssessmentType-hidden') as HTMLInputElement)?.value;
                      const markschemeIdValue = formData.get("markschemeId") || 
                        (document.getElementById('editMarkschemeId-hidden') as HTMLInputElement)?.value;
                      
                      updateQualificationMutation.mutate({
                        id: editingQualification.id,
                        level: levelValue as string,
                        genre: genreValue as string,
                        assessmentType: assessmentTypeValue as "exam" | "presentation" | "medal_test" | "rosette",
                        baseDuration: parseInt(formData.get("baseDuration") as string),
                        durationPerStudent: parseInt(formData.get("durationPerStudent") as string),
                        studentQuantityBreakpoint: parseInt(formData.get("studentQuantityBreakpoint") as string),
                        maxDuration: parseInt(formData.get("maxDuration") as string),
                        maxStudents: parseInt(formData.get("maxStudents") as string),
                        examFee: Math.round(parseFloat(formData.get("examFee") as string) * 100),
                        markschemeId: markschemeIdValue === "none" ? undefined : markschemeIdValue,
                        isActive: (document.getElementById('editIsActive-hidden') as HTMLInputElement)?.value === 'true',
                      });
                    }
                  }}
                  disabled={updateQualificationMutation.isPending}
                  data-testid="button-update-qualification"
                >
                  {updateQualificationMutation.isPending ? "Updating..." : "Update Qualification"}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}