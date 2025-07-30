import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus, Edit, Trash2, BookOpen, GraduationCap } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import type { Qualification, Markscheme, MarkschemeSection, GradeBoundary } from "@shared/schema";

interface MarkschemeWithSections extends Markscheme {
  sections: MarkschemeSection[];
}

export default function MarkschemeManagement() {
  const { toast } = useToast();
  const [selectedQualificationId, setSelectedQualificationId] = useState<string>("");
  const [showCreateMarkscheme, setShowCreateMarkscheme] = useState(false);
  const [showCreateSection, setShowCreateSection] = useState(false);
  const [showCreateBoundary, setShowCreateBoundary] = useState(false);
  const [markschemeForm, setMarkschemeForm] = useState({
    name: "",
    description: "",
  });
  const [sectionForm, setSectionForm] = useState({
    name: "",
    targetScore: "",
    sortOrder: "",
  });
  const [boundaryForm, setBoundaryForm] = useState({
    gradeName: "",
    minScore: "",
  });

  // Fetch qualifications
  const { data: qualifications = [] } = useQuery<Qualification[]>({
    queryKey: ["/api/qualifications"],
  });

  // Fetch markscheme for selected qualification
  const { data: markscheme, isLoading: markschemeLoading } = useQuery<MarkschemeWithSections | null>({
    queryKey: ["/api/admin/markschemes", selectedQualificationId],
    enabled: !!selectedQualificationId,
  });

  // Fetch grade boundaries for selected qualification
  const { data: gradeBoundaries = [] } = useQuery<GradeBoundary[]>({
    queryKey: ["/api/admin/grade-boundaries", selectedQualificationId],
    enabled: !!selectedQualificationId,
  });

  // Create markscheme mutation
  const createMarkschemeMutation = useMutation({
    mutationFn: async (data: any) => {
      return apiRequest("/api/admin/markschemes", "POST", {
        ...data,
        qualificationId: selectedQualificationId,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/markschemes", selectedQualificationId] });
      setShowCreateMarkscheme(false);
      setMarkschemeForm({ name: "", description: "" });
      toast({
        title: "Success",
        description: "Markscheme created successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: "Failed to create markscheme",
        variant: "destructive",
      });
    },
  });

  // Create section mutation
  const createSectionMutation = useMutation({
    mutationFn: async (data: any) => {
      return apiRequest("/api/admin/markscheme-sections", "POST", {
        ...data,
        markschemeId: markscheme?.id,
        targetScore: parseInt(data.targetScore),
        sortOrder: parseInt(data.sortOrder),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/markschemes", selectedQualificationId] });
      setShowCreateSection(false);
      setSectionForm({ name: "", targetScore: "", sortOrder: "" });
      toast({
        title: "Success",
        description: "Assessment section created successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: "Failed to create assessment section",
        variant: "destructive",
      });
    },
  });

  // Create grade boundary mutation
  const createBoundaryMutation = useMutation({
    mutationFn: async (data: any) => {
      return apiRequest("/api/admin/grade-boundaries", "POST", {
        ...data,
        qualificationId: selectedQualificationId,
        minScore: parseInt(data.minScore),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/grade-boundaries", selectedQualificationId] });
      setShowCreateBoundary(false);
      setBoundaryForm({ gradeName: "", minScore: "" });
      toast({
        title: "Success",
        description: "Grade boundary created successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: "Failed to create grade boundary",
        variant: "destructive",
      });
    },
  });

  const selectedQualification = qualifications.find(q => q.id === selectedQualificationId);

  return (
    <div className="container mx-auto p-6 space-y-6" data-testid="page-markscheme-management">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold" data-testid="text-page-title">Markscheme Management</h1>
          <p className="text-muted-foreground">Create and manage assessment markschemes and grade boundaries</p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BookOpen className="h-5 w-5" />
            Select Qualification
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div>
              <Label htmlFor="qualification-select">Qualification</Label>
              <Select
                value={selectedQualificationId}
                onValueChange={setSelectedQualificationId}
                data-testid="select-qualification"
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select a qualification to manage" />
                </SelectTrigger>
                <SelectContent>
                  {qualifications.map((qualification) => (
                    <SelectItem key={qualification.id} value={qualification.id}>
                      {qualification.level} {qualification.genre} - {qualification.assessmentType}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {selectedQualificationId && selectedQualification && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Markscheme Section */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <GraduationCap className="h-5 w-5" />
                  Assessment Markscheme
                </div>
                {!markscheme && (
                  <Button
                    onClick={() => setShowCreateMarkscheme(true)}
                    size="sm"
                    data-testid="button-create-markscheme"
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Create Markscheme
                  </Button>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {markschemeLoading ? (
                <div data-testid="text-loading">Loading markscheme...</div>
              ) : markscheme ? (
                <div className="space-y-4">
                  <div>
                    <h3 className="font-semibold" data-testid="text-markscheme-name">{markscheme.name}</h3>
                    <p className="text-sm text-muted-foreground" data-testid="text-markscheme-description">
                      {markscheme.description}
                    </p>
                  </div>

                  <div className="flex items-center justify-between">
                    <h4 className="font-medium">Assessment Sections</h4>
                    <Button
                      onClick={() => setShowCreateSection(true)}
                      size="sm"
                      variant="outline"
                      data-testid="button-add-section"
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Add Section
                    </Button>
                  </div>

                  {markscheme.sections && markscheme.sections.length > 0 ? (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Section</TableHead>
                          <TableHead>Target Score</TableHead>
                          <TableHead>Order</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {markscheme.sections
                          .sort((a, b) => a.sortOrder - b.sortOrder)
                          .map((section) => (
                            <TableRow key={section.id} data-testid={`row-section-${section.id}`}>
                              <TableCell data-testid={`cell-section-name-${section.id}`}>
                                {section.name}
                              </TableCell>
                              <TableCell data-testid={`cell-section-score-${section.id}`}>
                                {section.targetScore}
                              </TableCell>
                              <TableCell data-testid={`cell-section-order-${section.id}`}>
                                {section.sortOrder}
                              </TableCell>
                            </TableRow>
                          ))}
                      </TableBody>
                    </Table>
                  ) : (
                    <p className="text-sm text-muted-foreground" data-testid="text-no-sections">
                      No assessment sections defined yet
                    </p>
                  )}
                </div>
              ) : (
                <div className="text-center py-8">
                  <p className="text-muted-foreground mb-4" data-testid="text-no-markscheme">
                    No markscheme exists for this qualification
                  </p>
                  <Button
                    onClick={() => setShowCreateMarkscheme(true)}
                    data-testid="button-create-first-markscheme"
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Create Markscheme
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Grade Boundaries Section */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <GraduationCap className="h-5 w-5" />
                  Grade Boundaries
                </div>
                <Button
                  onClick={() => setShowCreateBoundary(true)}
                  size="sm"
                  variant="outline"
                  data-testid="button-add-boundary"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add Boundary
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {gradeBoundaries.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Grade</TableHead>
                      <TableHead>Minimum Score</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {gradeBoundaries
                      .sort((a, b) => b.minScore - a.minScore)
                      .map((boundary) => (
                        <TableRow key={boundary.id} data-testid={`row-boundary-${boundary.id}`}>
                          <TableCell data-testid={`cell-boundary-grade-${boundary.id}`}>
                            {boundary.gradeName}
                          </TableCell>
                          <TableCell data-testid={`cell-boundary-score-${boundary.id}`}>
                            {boundary.minScore}
                          </TableCell>
                        </TableRow>
                      ))}
                  </TableBody>
                </Table>
              ) : (
                <p className="text-sm text-muted-foreground" data-testid="text-no-boundaries">
                  No grade boundaries defined yet
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Create Markscheme Dialog */}
      <Dialog open={showCreateMarkscheme} onOpenChange={setShowCreateMarkscheme}>
        <DialogContent data-testid="dialog-create-markscheme">
          <DialogHeader>
            <DialogTitle>Create Markscheme</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="markscheme-name">Name</Label>
              <Input
                id="markscheme-name"
                value={markschemeForm.name}
                onChange={(e) => setMarkschemeForm({ ...markschemeForm, name: e.target.value })}
                placeholder="e.g., Grade 1 Ballet Assessment"
                data-testid="input-markscheme-name"
              />
            </div>
            <div>
              <Label htmlFor="markscheme-description">Description</Label>
              <Textarea
                id="markscheme-description"
                value={markschemeForm.description}
                onChange={(e) => setMarkschemeForm({ ...markschemeForm, description: e.target.value })}
                placeholder="Brief description of the assessment criteria"
                data-testid="input-markscheme-description"
              />
            </div>
            <div className="flex justify-end space-x-2">
              <Button
                variant="outline"
                onClick={() => setShowCreateMarkscheme(false)}
                data-testid="button-cancel-markscheme"
              >
                Cancel
              </Button>
              <Button
                onClick={() => createMarkschemeMutation.mutate(markschemeForm)}
                disabled={createMarkschemeMutation.isPending}
                data-testid="button-save-markscheme"
              >
                {createMarkschemeMutation.isPending ? "Creating..." : "Create Markscheme"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Create Section Dialog */}
      <Dialog open={showCreateSection} onOpenChange={setShowCreateSection}>
        <DialogContent data-testid="dialog-create-section">
          <DialogHeader>
            <DialogTitle>Add Assessment Section</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="section-name">Section Name</Label>
              <Input
                id="section-name"
                value={sectionForm.name}
                onChange={(e) => setSectionForm({ ...sectionForm, name: e.target.value })}
                placeholder="e.g., Technique, Musicality, Expression"
                data-testid="input-section-name"
              />
            </div>
            <div>
              <Label htmlFor="section-target">Target Score</Label>
              <Input
                id="section-target"
                type="number"
                value={sectionForm.targetScore}
                onChange={(e) => setSectionForm({ ...sectionForm, targetScore: e.target.value })}
                placeholder="e.g., 25"
                data-testid="input-section-target"
              />
            </div>
            <div>
              <Label htmlFor="section-order">Display Order</Label>
              <Input
                id="section-order"
                type="number"
                value={sectionForm.sortOrder}
                onChange={(e) => setSectionForm({ ...sectionForm, sortOrder: e.target.value })}
                placeholder="e.g., 1"
                data-testid="input-section-order"
              />
            </div>
            <div className="flex justify-end space-x-2">
              <Button
                variant="outline"
                onClick={() => setShowCreateSection(false)}
                data-testid="button-cancel-section"
              >
                Cancel
              </Button>
              <Button
                onClick={() => createSectionMutation.mutate(sectionForm)}
                disabled={createSectionMutation.isPending}
                data-testid="button-save-section"
              >
                {createSectionMutation.isPending ? "Adding..." : "Add Section"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Create Grade Boundary Dialog */}
      <Dialog open={showCreateBoundary} onOpenChange={setShowCreateBoundary}>
        <DialogContent data-testid="dialog-create-boundary">
          <DialogHeader>
            <DialogTitle>Add Grade Boundary</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="boundary-grade">Grade</Label>
              <Input
                id="boundary-grade"
                value={boundaryForm.gradeName}
                onChange={(e) => setBoundaryForm({ ...boundaryForm, gradeName: e.target.value })}
                placeholder="e.g., Distinction, Merit, Pass"
                data-testid="input-boundary-grade"
              />
            </div>
            <div>
              <Label htmlFor="boundary-score">Minimum Score</Label>
              <Input
                id="boundary-score"
                type="number"
                value={boundaryForm.minScore}
                onChange={(e) => setBoundaryForm({ ...boundaryForm, minScore: e.target.value })}
                placeholder="e.g., 75"
                data-testid="input-boundary-score"
              />
            </div>
            <div className="flex justify-end space-x-2">
              <Button
                variant="outline"
                onClick={() => setShowCreateBoundary(false)}
                data-testid="button-cancel-boundary"
              >
                Cancel
              </Button>
              <Button
                onClick={() => createBoundaryMutation.mutate(boundaryForm)}
                disabled={createBoundaryMutation.isPending}
                data-testid="button-save-boundary"
              >
                {createBoundaryMutation.isPending ? "Adding..." : "Add Boundary"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}