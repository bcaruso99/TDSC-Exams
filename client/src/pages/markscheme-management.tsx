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
import { Plus, Edit, Link, BookOpen, GraduationCap, FileText } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import type { Qualification, Markscheme, MarkschemeSection } from "@shared/schema";

interface MarkschemeWithSections extends Markscheme {
  sections: MarkschemeSection[];
}

export default function MarkschemeManagement() {
  const { toast } = useToast();
  const [selectedMarkschemeId, setSelectedMarkschemeId] = useState<string>("");
  const [showCreateMarkscheme, setShowCreateMarkscheme] = useState(false);
  const [showCreateSection, setShowCreateSection] = useState(false);
  const [showAssignToQualification, setShowAssignToQualification] = useState(false);
  const [markschemeForm, setMarkschemeForm] = useState({
    name: "",
    description: "",
    totalMarks: "100",
  });
  const [sectionForm, setSectionForm] = useState({
    name: "",
    description: "",
    targetScore: "",
    sortOrder: "",
  });
  const [assignmentForm, setAssignmentForm] = useState({
    qualificationId: "",
  });

  // Fetch all markschemes
  const { data: markschemes = [] } = useQuery<Markscheme[]>({
    queryKey: ["/api/admin/markschemes"],
  });

  // Fetch selected markscheme with sections
  const { data: selectedMarkscheme, isLoading: markschemeLoading } = useQuery<MarkschemeWithSections | null>({
    queryKey: ["/api/admin/markschemes", selectedMarkschemeId],
    enabled: !!selectedMarkschemeId,
  });

  // Fetch qualifications for assignment
  const { data: qualifications = [] } = useQuery<Qualification[]>({
    queryKey: ["/api/qualifications"],
  });

  // Create markscheme mutation
  const createMarkschemeMutation = useMutation({
    mutationFn: async (data: any) => {
      return apiRequest("/api/admin/markschemes", "POST", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/markschemes"] });
      setShowCreateMarkscheme(false);
      setMarkschemeForm({ name: "", description: "", totalMarks: "100" });
      toast({
        title: "Success",
        description: "Markscheme created successfully",
      });
    },
    onError: () => {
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
        markschemeId: selectedMarkschemeId,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/markschemes", selectedMarkschemeId] });
      setShowCreateSection(false);
      setSectionForm({ name: "", description: "", targetScore: "", sortOrder: "" });
      toast({
        title: "Success",
        description: "Section created successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to create section",
        variant: "destructive",
      });
    },
  });

  // Assign markscheme to qualification mutation
  const assignMarkschemeTransaction = useMutation({
    mutationFn: async (data: { qualificationId: string; markschemeId: string }) => {
      return apiRequest(`/api/qualifications/${data.qualificationId}/markscheme`, "PUT", {
        markschemeId: data.markschemeId,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/qualifications"] });
      setShowAssignToQualification(false);
      setAssignmentForm({ qualificationId: "" });
      toast({
        title: "Success",
        description: "Markscheme assigned to qualification successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to assign markscheme",
        variant: "destructive",
      });
    },
  });

  const handleCreateMarkscheme = () => {
    createMarkschemeMutation.mutate({
      name: markschemeForm.name,
      description: markschemeForm.description,
      totalMarks: parseInt(markschemeForm.totalMarks),
    });
  };

  const handleCreateSection = () => {
    const nextSortOrder = selectedMarkscheme?.sections?.length || 0;
    createSectionMutation.mutate({
      name: sectionForm.name,
      description: sectionForm.description,
      targetScore: parseInt(sectionForm.targetScore),
      sortOrder: sectionForm.sortOrder ? parseInt(sectionForm.sortOrder) : nextSortOrder,
    });
  };

  const handleAssignMarkscheme = () => {
    if (selectedMarkschemeId && assignmentForm.qualificationId) {
      assignMarkschemeTransaction.mutate({
        qualificationId: assignmentForm.qualificationId,
        markschemeId: selectedMarkschemeId,
      });
    }
  };

  // Get qualifications using the selected markscheme
  const qualificationsUsingMarkscheme = qualifications.filter(
    q => q.markschemeId === selectedMarkschemeId
  );

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-4">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white" data-testid="heading-markschemes">
              Markscheme Management
            </h1>
            <p className="text-gray-600 dark:text-gray-400" data-testid="text-description">
              Create and manage independent markschemes, then assign them to qualifications
            </p>
          </div>
          <Button
            onClick={() => setShowCreateMarkscheme(true)}
            data-testid="button-create-markscheme"
          >
            <Plus className="h-4 w-4 mr-2" />
            Create Markscheme
          </Button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Markschemes List */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BookOpen className="h-5 w-5" />
                Available Markschemes
              </CardTitle>
            </CardHeader>
            <CardContent>
              {markschemes.length > 0 ? (
                <div className="space-y-2">
                  {markschemes.map((markscheme) => (
                    <div
                      key={markscheme.id}
                      className={`p-3 rounded-lg border cursor-pointer transition-colors ${
                        selectedMarkschemeId === markscheme.id
                          ? "bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800"
                          : "bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700"
                      }`}
                      onClick={() => setSelectedMarkschemeId(markscheme.id)}
                      data-testid={`markscheme-${markscheme.id}`}
                    >
                      <div className="font-medium" data-testid={`markscheme-name-${markscheme.id}`}>
                        {markscheme.name}
                      </div>
                      <div className="text-sm text-gray-600 dark:text-gray-400" data-testid={`markscheme-description-${markscheme.id}`}>
                        {markscheme.description}
                      </div>
                      <div className="text-xs text-gray-500 dark:text-gray-500" data-testid={`markscheme-total-${markscheme.id}`}>
                        Total Marks: {markscheme.totalMarks}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-600 dark:text-gray-400" data-testid="text-no-markschemes">
                    No markschemes created yet
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Selected Markscheme Details */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <GraduationCap className="h-5 w-5" />
                  Markscheme Details
                </div>
                {selectedMarkschemeId && (
                  <div className="flex gap-2">
                    <Button
                      onClick={() => setShowCreateSection(true)}
                      size="sm"
                      data-testid="button-add-section"
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Add Section
                    </Button>
                    <Button
                      onClick={() => setShowAssignToQualification(true)}
                      size="sm"
                      variant="outline"
                      data-testid="button-assign-qualification"
                    >
                      <Link className="h-4 w-4 mr-2" />
                      Assign
                    </Button>
                  </div>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {markschemeLoading ? (
                <div data-testid="text-loading">Loading markscheme...</div>
              ) : selectedMarkscheme ? (
                <div className="space-y-6">
                  <div>
                    <h3 className="font-semibold mb-2" data-testid="selected-markscheme-name">
                      {selectedMarkscheme.name}
                    </h3>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-4" data-testid="selected-markscheme-description">
                      {selectedMarkscheme.description}
                    </p>
                    <p className="text-sm font-medium" data-testid="selected-markscheme-total">
                      Total Marks: {selectedMarkscheme.totalMarks}
                    </p>
                  </div>

                  {/* Assessment Sections */}
                  <div>
                    <h4 className="font-medium mb-3">Assessment Sections</h4>
                    {selectedMarkscheme.sections && selectedMarkscheme.sections.length > 0 ? (
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Section</TableHead>
                            <TableHead>Target Score</TableHead>
                            <TableHead>Order</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {selectedMarkscheme.sections
                            .sort((a, b) => a.sortOrder - b.sortOrder)
                            .map((section) => (
                              <TableRow key={section.id} data-testid={`section-row-${section.id}`}>
                                <TableCell data-testid={`section-name-${section.id}`}>
                                  <div className="font-medium">{section.name}</div>
                                  {section.description && (
                                    <div className="text-sm text-gray-600 dark:text-gray-400">
                                      {section.description}
                                    </div>
                                  )}
                                </TableCell>
                                <TableCell data-testid={`section-score-${section.id}`}>
                                  {section.targetScore}
                                </TableCell>
                                <TableCell data-testid={`section-order-${section.id}`}>
                                  {section.sortOrder}
                                </TableCell>
                              </TableRow>
                            ))}
                        </TableBody>
                      </Table>
                    ) : (
                      <p className="text-sm text-gray-600 dark:text-gray-400" data-testid="text-no-sections">
                        No assessment sections defined yet
                      </p>
                    )}
                  </div>

                  {/* Qualifications using this markscheme */}
                  <div>
                    <h4 className="font-medium mb-3">Qualifications Using This Markscheme</h4>
                    {qualificationsUsingMarkscheme.length > 0 ? (
                      <div className="space-y-2">
                        {qualificationsUsingMarkscheme.map((qualification) => (
                          <div
                            key={qualification.id}
                            className="p-2 bg-gray-50 dark:bg-gray-800 rounded"
                            data-testid={`qualification-${qualification.id}`}
                          >
                            <span className="font-medium">
                              {qualification.level} {qualification.genre}
                            </span>
                            <span className="text-sm text-gray-600 dark:text-gray-400 ml-2">
                              ({qualification.assessmentType})
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-gray-600 dark:text-gray-400" data-testid="text-no-qualifications">
                        No qualifications assigned to this markscheme yet
                      </p>
                    )}
                  </div>
                </div>
              ) : (
                <div className="text-center py-8">
                  <p className="text-gray-600 dark:text-gray-400" data-testid="text-select-markscheme">
                    Select a markscheme to view details
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Create Markscheme Dialog */}
        <Dialog open={showCreateMarkscheme} onOpenChange={setShowCreateMarkscheme}>
          <DialogContent data-testid="dialog-create-markscheme">
            <DialogHeader>
              <DialogTitle>Create New Markscheme</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="name">Name</Label>
                <Input
                  id="name"
                  value={markschemeForm.name}
                  onChange={(e) => setMarkschemeForm({ ...markschemeForm, name: e.target.value })}
                  placeholder="e.g., Primary Ballet Assessment"
                  data-testid="input-markscheme-name"
                />
              </div>
              <div>
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={markschemeForm.description}
                  onChange={(e) => setMarkschemeForm({ ...markschemeForm, description: e.target.value })}
                  placeholder="Describe the markscheme..."
                  data-testid="textarea-markscheme-description"
                />
              </div>
              <div>
                <Label htmlFor="totalMarks">Total Marks</Label>
                <Input
                  id="totalMarks"
                  type="number"
                  value={markschemeForm.totalMarks}
                  onChange={(e) => setMarkschemeForm({ ...markschemeForm, totalMarks: e.target.value })}
                  data-testid="input-total-marks"
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button
                  variant="outline"
                  onClick={() => setShowCreateMarkscheme(false)}
                  data-testid="button-cancel-markscheme"
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleCreateMarkscheme}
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
                <Label htmlFor="sectionName">Section Name</Label>
                <Input
                  id="sectionName"
                  value={sectionForm.name}
                  onChange={(e) => setSectionForm({ ...sectionForm, name: e.target.value })}
                  placeholder="e.g., Technique, Musicality, Expression"
                  data-testid="input-section-name"
                />
              </div>
              <div>
                <Label htmlFor="sectionDescription">Description</Label>
                <Textarea
                  id="sectionDescription"
                  value={sectionForm.description}
                  onChange={(e) => setSectionForm({ ...sectionForm, description: e.target.value })}
                  placeholder="Describe what this section assesses..."
                  data-testid="textarea-section-description"
                />
              </div>
              <div>
                <Label htmlFor="targetScore">Target Score</Label>
                <Input
                  id="targetScore"
                  type="number"
                  value={sectionForm.targetScore}
                  onChange={(e) => setSectionForm({ ...sectionForm, targetScore: e.target.value })}
                  placeholder="Maximum marks for this section"
                  data-testid="input-target-score"
                />
              </div>
              <div>
                <Label htmlFor="sortOrder">Sort Order (optional)</Label>
                <Input
                  id="sortOrder"
                  type="number"
                  value={sectionForm.sortOrder}
                  onChange={(e) => setSectionForm({ ...sectionForm, sortOrder: e.target.value })}
                  placeholder="Order in assessment (auto-assigned if blank)"
                  data-testid="input-sort-order"
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button
                  variant="outline"
                  onClick={() => setShowCreateSection(false)}
                  data-testid="button-cancel-section"
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleCreateSection}
                  disabled={createSectionMutation.isPending}
                  data-testid="button-save-section"
                >
                  {createSectionMutation.isPending ? "Adding..." : "Add Section"}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Assign to Qualification Dialog */}
        <Dialog open={showAssignToQualification} onOpenChange={setShowAssignToQualification}>
          <DialogContent data-testid="dialog-assign-qualification">
            <DialogHeader>
              <DialogTitle>Assign Markscheme to Qualification</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="qualification">Select Qualification</Label>
                <Select
                  value={assignmentForm.qualificationId}
                  onValueChange={(value) => setAssignmentForm({ ...assignmentForm, qualificationId: value })}
                >
                  <SelectTrigger data-testid="select-qualification">
                    <SelectValue placeholder="Choose a qualification..." />
                  </SelectTrigger>
                  <SelectContent>
                    {qualifications.map((qualification) => (
                      <SelectItem
                        key={qualification.id}
                        value={qualification.id}
                        data-testid={`option-qualification-${qualification.id}`}
                      >
                        {qualification.level} {qualification.genre} ({qualification.assessmentType})
                        {qualification.markschemeId && (
                          <span className="text-sm text-gray-500 ml-2">
                            (Already has markscheme)
                          </span>
                        )}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex justify-end gap-2">
                <Button
                  variant="outline"
                  onClick={() => setShowAssignToQualification(false)}
                  data-testid="button-cancel-assignment"
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleAssignMarkscheme}
                  disabled={assignMarkschemeTransaction.isPending || !assignmentForm.qualificationId}
                  data-testid="button-save-assignment"
                >
                  {assignMarkschemeTransaction.isPending ? "Assigning..." : "Assign Markscheme"}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}