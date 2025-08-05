import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Calendar, Building2, Users, DollarSign, Filter, UserCheck, Eye, CheckCircle, XCircle, ArrowRightLeft, Percent } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { Link } from "wouter";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";

type TimetableWithDetails = {
  id: string;
  name: string;
  startDate: string;
  startTime: string;
  numberOfDays: number;
  status: string;
  paymentStatus: string;
  paymentDueDate: string;
  totalFees: number;
  examinerCost: number;
  createdAt: string;
  schoolName: string;
  schoolOwner: string;
  venueName: string;
  examinerName: string | null;
  subjectToCashback?: boolean;
  cashbackPercentage?: number;
  cashbackAmount?: number;
  balanceAfterCashback?: number;
};

type ExaminerUser = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: string;
  isActive: boolean;
};

type StudentTransfer = {
  id: string;
  transferCode: string;
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
  requestDate: string;
  responseDate?: string;
  notes?: string;
  student: {
    id: string;
    studentId: string;
    firstName: string;
    lastName: string;
  };
  fromSchool: {
    id: string;
    name: string;
  };
  toSchool?: {
    id: string;
    name: string;
  };
};

export default function AdminDashboard() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [examinerFilter, setExaminerFilter] = useState<string>("all");
  const [schoolFilter, setSchoolFilter] = useState<string>("");
  const [selectedTimetable, setSelectedTimetable] = useState<TimetableWithDetails | null>(null);
  const [isAssignDialogOpen, setIsAssignDialogOpen] = useState(false);
  const [isReassignDialogOpen, setIsReassignDialogOpen] = useState(false);
  const [selectedExaminerId, setSelectedExaminerId] = useState<string>("");
  const [isApprovalDialogOpen, setIsApprovalDialogOpen] = useState(false);
  const [transferStatusFilter, setTransferStatusFilter] = useState<string>("all");

  // Redirect if not system admin
  useEffect(() => {
    if (user && user.role !== 'system_admin') {
      toast({
        title: "Unauthorized",
        description: "You don't have permission to access this page.",
        variant: "destructive",
      });
    }
  }, [user, toast]);

  const { data: timetables = [], isLoading: timetablesLoading } = useQuery({
    queryKey: ["/api/admin/timetables"],
    enabled: user?.role === 'system_admin',
  });

  const { data: transfers = [], isLoading: transfersLoading } = useQuery({
    queryKey: ["/api/admin/student-transfers"],
    enabled: user?.role === 'system_admin',
  });

  const { data: examiners = [], isLoading: examinersLoading } = useQuery({
    queryKey: ["/api/users/examiners"],
    enabled: user?.role === 'system_admin',
  });

  const { data: systemSettings = [] } = useQuery({
    queryKey: ["/api/admin/system-settings"],
    enabled: user?.role === 'system_admin',
  });

  const defaultCashbackPercentage = systemSettings.find(s => s.key === 'default_cashback_percentage')?.value || '15';

  const assignExaminerMutation = useMutation({
    mutationFn: async ({ timetableId, examinerId }: { timetableId: string; examinerId: string }) => {
      return apiRequest(`/api/timetables/${timetableId}/assign-examiner`, "POST", { examinerId });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/timetables"] });
      setIsAssignDialogOpen(false);
      setIsReassignDialogOpen(false);
      setSelectedTimetable(null);
      toast({
        title: "Success",
        description: "Examiner assigned successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to assign examiner",
        variant: "destructive",
      });
    },
  });

  const approveTimetableMutation = useMutation({
    mutationFn: async (timetableId: string) => {
      return apiRequest(`/api/timetables/${timetableId}/approve`, "POST", {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/timetables"] });
      setIsApprovalDialogOpen(false);
      setSelectedTimetable(null);
      toast({
        title: "Success",
        description: "Timetable approved successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to approve timetable",
        variant: "destructive",
      });
    },
  });

  const updateCashbackMutation = useMutation({
    mutationFn: async ({ timetableId, subjectToCashback }: { timetableId: string; subjectToCashback: boolean }) => {
      return apiRequest(`/api/timetables/${timetableId}/cashback`, "PATCH", { 
        subjectToCashback,
        cashbackPercentage: subjectToCashback ? parseInt(defaultCashbackPercentage) : 0
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/timetables"] });
      toast({
        title: "Success",
        description: "Cashback setting updated successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to update cashback setting",
        variant: "destructive",
      });
    },
  });

  const handleAssignExaminer = (timetable: TimetableWithDetails) => {
    setSelectedTimetable(timetable);
    setIsAssignDialogOpen(true);
  };

  const handleReassignExaminer = (timetable: TimetableWithDetails) => {
    setSelectedTimetable(timetable);
    setIsReassignDialogOpen(true);
  };

  const handleApproveTimetable = (timetable: TimetableWithDetails) => {
    setSelectedTimetable(timetable);
    setIsApprovalDialogOpen(true);
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-GB', {
      style: 'currency',
      currency: 'GBP',
    }).format(amount / 100);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  };

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case 'draft': return 'secondary';
      case 'submitted': return 'default';
      case 'approved': return 'default';
      case 'examiner_assigned': return 'default';
      case 'assessed': return 'default';
      case 'completed': return 'default';
      default: return 'secondary';
    }
  };

  const getPaymentStatusBadgeVariant = (status: string) => {
    switch (status) {
      case 'due': return 'default';
      case 'overdue': return 'destructive';
      case 'paid': return 'default';
      default: return 'secondary';
    }
  };

  // Filter timetables
  const filteredTimetables = (timetables as TimetableWithDetails[]).filter((timetable: TimetableWithDetails) => {
    if (statusFilter !== "all" && timetable.status !== statusFilter) return false;
    if (examinerFilter === "assigned" && !timetable.examinerName) return false;
    if (examinerFilter === "unassigned" && timetable.examinerName) return false;
    if (examinerFilter !== "all" && examinerFilter !== "assigned" && examinerFilter !== "unassigned") {
      const examiner = (examiners as ExaminerUser[]).find((e: ExaminerUser) => e.id === examinerFilter);
      if (examiner && timetable.examinerName !== `${examiner.firstName} ${examiner.lastName}`) return false;
    }
    if (schoolFilter && !timetable.schoolName.toLowerCase().includes(schoolFilter.toLowerCase())) return false;
    return true;
  });

  // Calculate totals
  const totalExamCosts = filteredTimetables.reduce((sum: number, t: TimetableWithDetails) => sum + (t.examinerCost || 0), 0);
  const totalExamFees = filteredTimetables.reduce((sum: number, t: TimetableWithDetails) => sum + (t.totalFees || 0), 0);

  // Filter transfers
  const filteredTransfers = (transfers as StudentTransfer[]).filter((transfer: StudentTransfer) => {
    if (transferStatusFilter !== "all" && transfer.status !== transferStatusFilter) return false;
    return true;
  });

  if (user?.role !== 'system_admin') {
    return (
      <div className="container mx-auto py-6">
        <div className="text-center py-12">
          <h1 className="text-2xl font-bold text-destructive">Access Denied</h1>
          <p className="text-muted-foreground mt-2">You don't have permission to access this page.</p>
        </div>
      </div>
    );
  }

  if (timetablesLoading || examinersLoading || transfersLoading) {
    return (
      <div className="container mx-auto py-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-lg">Loading admin dashboard...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold">System Administration</h1>
          <p className="text-muted-foreground">Manage all school timetables and examiner assignments</p>
        </div>
        <div className="flex gap-2">
          <Link to="/examiner-management">
            <Button variant="outline" data-testid="button-manage-examiners">
              <UserCheck className="mr-2 h-4 w-4" />
              Manage Examiners
            </Button>
          </Link>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Timetables</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-total-timetables">{filteredTimetables.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Exam Fees</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-total-fees">{formatCurrency(totalExamFees)}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Examiner Costs</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-total-examiner-costs">{formatCurrency(totalExamCosts)}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Net Revenue</CardTitle>
            <Building2 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-net-revenue">{formatCurrency(totalExamFees - totalExamCosts)}</div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-4 mb-6 p-4 bg-muted/50 rounded-lg">
        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4" />
          <span className="text-sm font-medium">Filters:</span>
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-48" data-testid="select-status-filter">
            <SelectValue placeholder="Filter by status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="draft">Draft</SelectItem>
            <SelectItem value="pending_approval">Pending Approval</SelectItem>
            <SelectItem value="approved">Approved</SelectItem>
            <SelectItem value="rejected">Rejected</SelectItem>
            <SelectItem value="examiner_assigned">Examiner Assigned</SelectItem>
            <SelectItem value="assessed">Assessed</SelectItem>
            <SelectItem value="completed">Completed</SelectItem>
          </SelectContent>
        </Select>
        <Select value={examinerFilter} onValueChange={setExaminerFilter}>
          <SelectTrigger className="w-48" data-testid="select-examiner-filter">
            <SelectValue placeholder="Filter by examiner" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Examiners</SelectItem>
            <SelectItem value="assigned">Has Examiner</SelectItem>
            <SelectItem value="unassigned">No Examiner</SelectItem>
            {(examiners as ExaminerUser[]).map((examiner: ExaminerUser) => (
              <SelectItem key={examiner.id} value={examiner.id}>
                {examiner.firstName} {examiner.lastName}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Input
          placeholder="Filter by school name..."
          value={schoolFilter}
          onChange={(e) => setSchoolFilter(e.target.value)}
          className="w-64"
          data-testid="input-school-filter"
        />
      </div>

      {/* Timetables Table */}
      <div className="space-y-4">
        {filteredTimetables.length === 0 ? (
          <div className="text-center py-12">
            <Calendar className="mx-auto h-12 w-12 text-muted-foreground" />
            <h3 className="mt-4 text-lg font-semibold">No timetables found</h3>
            <p className="text-muted-foreground">No timetables match your current filters.</p>
          </div>
        ) : (
          filteredTimetables.map((timetable: TimetableWithDetails) => (
            <Card key={timetable.id} data-testid={`card-timetable-${timetable.id}`}>
              <CardContent className="p-6">
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="font-semibold text-lg">{timetable.name}</h3>
                      <Badge variant={getStatusBadgeVariant(timetable.status)}>
                        {timetable.status.replace('_', ' ')}
                      </Badge>
                      {timetable.paymentStatus && (
                        <Badge variant={getPaymentStatusBadgeVariant(timetable.paymentStatus)}>
                          {timetable.paymentStatus}
                        </Badge>
                      )}
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                      <div>
                        <span className="text-muted-foreground">School:</span>
                        <p className="font-medium">{timetable.schoolName}</p>
                        <p className="text-xs text-muted-foreground">{timetable.schoolOwner}</p>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Venue:</span>
                        <p className="font-medium">{timetable.venueName}</p>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Date:</span>
                        <p className="font-medium">{formatDate(timetable.startDate)}</p>
                        <p className="text-xs text-muted-foreground">{timetable.numberOfDays} day(s)</p>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Examiner:</span>
                        <p className="font-medium">
                          {timetable.examinerName || (
                            <span className="text-muted-foreground">Not assigned</span>
                          )}
                        </p>
                      </div>
                    </div>
                    <div className="flex gap-6 mt-4 text-sm">
                      <div>
                        <span className="text-muted-foreground">Exam Fees:</span>
                        <span className="ml-2 font-semibold">{formatCurrency(timetable.totalFees)}</span>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Examiner Cost:</span>
                        <span className="ml-2 font-semibold">{formatCurrency(timetable.examinerCost || 0)}</span>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Net:</span>
                        <span className="ml-2 font-semibold">{formatCurrency(timetable.totalFees - (timetable.examinerCost || 0))}</span>
                      </div>
                    </div>
                    {/* Cashback Section */}
                    {(timetable.status === 'approved' || timetable.status === 'examiner_assigned' || timetable.status === 'assessed' || timetable.status === 'completed') && (
                      <div className="flex items-center justify-between mt-4 p-3 bg-gray-50 rounded-lg">
                        <div className="flex items-center gap-3">
                          <div className="flex items-center space-x-2">
                            <Switch
                              id={`cashback-${timetable.id}`}
                              checked={timetable.subjectToCashback || false}
                              onCheckedChange={(checked) => 
                                updateCashbackMutation.mutate({ 
                                  timetableId: timetable.id, 
                                  subjectToCashback: checked 
                                })
                              }
                              disabled={updateCashbackMutation.isPending}
                              data-testid={`switch-cashback-${timetable.id}`}
                            />
                            <Label htmlFor={`cashback-${timetable.id}`} className="text-sm font-medium">
                              Subject to {defaultCashbackPercentage}% Cashback
                            </Label>
                          </div>
                          <Percent className="h-4 w-4 text-muted-foreground" />
                        </div>
                        {timetable.subjectToCashback && timetable.cashbackAmount && (
                          <div className="text-sm">
                            <span className="text-muted-foreground">Cashback:</span>
                            <span className="ml-2 font-semibold text-green-600">-{formatCurrency(timetable.cashbackAmount)}</span>
                            <div className="text-xs text-muted-foreground">
                              Balance: {formatCurrency(timetable.balanceAfterCashback || timetable.totalFees)}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <Link to={`/timetables/${timetable.id}/preview`}>
                      <Button variant="outline" size="sm" data-testid={`button-view-${timetable.id}`}>
                        <Eye className="h-4 w-4" />
                      </Button>
                    </Link>
                    {timetable.status === 'pending_approval' && (
                      <Button
                        variant="default"
                        size="sm"
                        onClick={() => handleApproveTimetable(timetable)}
                        data-testid={`button-approve-${timetable.id}`}
                      >
                        <CheckCircle className="mr-2 h-4 w-4" />
                        Approve
                      </Button>
                    )}
                    {!timetable.examinerName && timetable.status === 'approved' && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleAssignExaminer(timetable)}
                        data-testid={`button-assign-examiner-${timetable.id}`}
                      >
                        <UserCheck className="mr-2 h-4 w-4" />
                        Assign Examiner
                      </Button>
                    )}
                    {timetable.examinerName && (timetable.status === 'approved' || timetable.status === 'examiner_assigned') && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleReassignExaminer(timetable)}
                        data-testid={`button-reassign-examiner-${timetable.id}`}
                      >
                        <ArrowRightLeft className="mr-2 h-4 w-4" />
                        Reassign
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* Assign Examiner Dialog */}
      <Dialog open={isAssignDialogOpen} onOpenChange={setIsAssignDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Assign Examiner</DialogTitle>
            <DialogDescription>
              Select an examiner to assign to this timetable. The examiner cost will be automatically calculated.
            </DialogDescription>
          </DialogHeader>
          {selectedTimetable && (
            <div className="space-y-4">
              <div>
                <h4 className="font-medium">Timetable: {selectedTimetable.name}</h4>
                <p className="text-sm text-muted-foreground">
                  {selectedTimetable.schoolName} • {formatDate(selectedTimetable.startDate)} • {selectedTimetable.numberOfDays} day(s)
                </p>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Select Examiner:</label>
                <Select
                  onValueChange={(examinerId) => {
                    assignExaminerMutation.mutate({
                      timetableId: selectedTimetable.id,
                      examinerId,
                    });
                  }}
                >
                  <SelectTrigger data-testid="select-examiner">
                    <SelectValue placeholder="Choose an examiner..." />
                  </SelectTrigger>
                  <SelectContent>
                    {(examiners as ExaminerUser[]).map((examiner: ExaminerUser) => (
                      <SelectItem key={examiner.id} value={examiner.id}>
                        <div className="flex justify-between items-center w-full">
                          <span>{examiner.firstName} {examiner.lastName}</span>
                          <span className="text-xs text-muted-foreground ml-4">
                            {examiner.email}
                          </span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Reassign Examiner Dialog */}
      <Dialog open={isReassignDialogOpen} onOpenChange={setIsReassignDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reassign Examiner</DialogTitle>
            <DialogDescription>
              Change the examiner assigned to this timetable. The examiner cost will be recalculated automatically.
            </DialogDescription>
          </DialogHeader>
          {selectedTimetable && (
            <div className="space-y-4">
              <div>
                <h4 className="font-medium">Timetable: {selectedTimetable.name}</h4>
                <p className="text-sm text-muted-foreground">
                  {selectedTimetable.schoolName} • {formatDate(selectedTimetable.startDate)} • {selectedTimetable.numberOfDays} day(s)
                </p>
                <p className="text-sm">
                  <span className="text-muted-foreground">Currently assigned to:</span>{" "}
                  <span className="font-medium">{selectedTimetable.examinerName}</span>
                </p>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Select New Examiner:</label>
                <Select
                  onValueChange={(examinerId) => {
                    assignExaminerMutation.mutate({
                      timetableId: selectedTimetable.id,
                      examinerId,
                    });
                    setIsReassignDialogOpen(false);
                  }}
                >
                  <SelectTrigger data-testid="select-reassign-examiner">
                    <SelectValue placeholder="Choose a different examiner..." />
                  </SelectTrigger>
                  <SelectContent>
                    {(examiners as ExaminerUser[]).map((examiner: ExaminerUser) => (
                      <SelectItem key={examiner.id} value={examiner.id}>
                        <div className="flex justify-between items-center w-full">
                          <span>{examiner.firstName} {examiner.lastName}</span>
                          <span className="text-xs text-muted-foreground ml-4">
                            {examiner.email}
                          </span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Approve Timetable Dialog */}
      <Dialog open={isApprovalDialogOpen} onOpenChange={setIsApprovalDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Approve Timetable</DialogTitle>
            <DialogDescription>
              Review and approve this timetable submission. This will set payment terms and enable examiner assignment.
            </DialogDescription>
          </DialogHeader>
          {selectedTimetable && (
            <div className="space-y-4">
              <div>
                <h4 className="font-medium">Timetable: {selectedTimetable.name}</h4>
                <p className="text-sm text-muted-foreground">
                  {selectedTimetable.schoolName} • {formatDate(selectedTimetable.startDate)} • {selectedTimetable.numberOfDays} day(s)
                </p>
              </div>
              <div className="space-y-2">
                <p className="text-sm">
                  Are you sure you want to approve this timetable? This will:
                </p>
                <ul className="text-sm text-muted-foreground list-disc list-inside space-y-1">
                  <li>Change status to "approved"</li>
                  <li>Make payment due based on school's payment terms</li>
                  <li>Allow examiner assignment</li>
                </ul>
              </div>
              <div className="flex gap-2 justify-end">
                <Button
                  variant="outline"
                  onClick={() => setIsApprovalDialogOpen(false)}
                  data-testid="button-cancel-approval"
                >
                  Cancel
                </Button>
                <Button
                  onClick={() => approveTimetableMutation.mutate(selectedTimetable.id)}
                  disabled={approveTimetableMutation.isPending}
                  data-testid="button-confirm-approval"
                >
                  {approveTimetableMutation.isPending ? "Approving..." : "Approve Timetable"}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Student Transfer Activity Section */}
      <Card className="mt-6">
        <CardHeader>
          <div className="flex justify-between items-center">
            <div className="flex items-center">
              <ArrowRightLeft className="h-5 w-5 mr-2" />
              <div>
                <CardTitle>Student Transfer Activity</CardTitle>
                <p className="text-sm text-muted-foreground">Monitor all inter-school student transfers</p>
              </div>
            </div>
            <div className="flex gap-2">
              <Select value={transferStatusFilter} onValueChange={setTransferStatusFilter}>
                <SelectTrigger className="w-40" data-testid="select-transfer-status-filter">
                  <SelectValue placeholder="All Statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="approved">Approved</SelectItem>
                  <SelectItem value="rejected">Rejected</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {filteredTransfers.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <ArrowRightLeft className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No student transfers found</p>
              <p className="text-sm">Transfer requests will appear here when schools initiate them</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b">
                    <th className="text-left p-2 font-medium">Transfer Code</th>
                    <th className="text-left p-2 font-medium">Student</th>
                    <th className="text-left p-2 font-medium">From School</th>
                    <th className="text-left p-2 font-medium">To School</th>
                    <th className="text-left p-2 font-medium">Reason</th>
                    <th className="text-left p-2 font-medium">Request Date</th>
                    <th className="text-left p-2 font-medium">Status</th>
                    <th className="text-left p-2 font-medium">Response Date</th>
                    <th className="text-left p-2 font-medium">Notes</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTransfers.map((transfer: StudentTransfer) => (
                    <tr key={transfer.id} className="border-b hover:bg-muted/50" data-testid={`row-admin-transfer-${transfer.id}`}>
                      <td className="p-2" data-testid={`text-admin-transfer-code-${transfer.id}`}>
                        <span className="font-mono text-sm bg-gray-100 px-2 py-1 rounded">
                          {transfer.transferCode}
                        </span>
                      </td>
                      <td className="p-2" data-testid={`text-admin-student-${transfer.id}`}>
                        <div>
                          <p className="font-medium">{transfer.student.firstName} {transfer.student.lastName}</p>
                          <p className="text-xs text-muted-foreground">ID: {transfer.student.studentId}</p>
                        </div>
                      </td>
                      <td className="p-2" data-testid={`text-admin-from-school-${transfer.id}`}>
                        {transfer.fromSchool.name}
                      </td>
                      <td className="p-2" data-testid={`text-admin-to-school-${transfer.id}`}>
                        {transfer.toSchool?.name || 'Pending assignment'}
                      </td>
                      <td className="p-2" data-testid={`text-admin-reason-${transfer.id}`}>
                        <div className="max-w-xs truncate" title={transfer.reason}>
                          {transfer.reason}
                        </div>
                      </td>
                      <td className="p-2" data-testid={`text-admin-request-date-${transfer.id}`}>
                        {formatDate(transfer.requestDate)}
                      </td>
                      <td className="p-2" data-testid={`badge-admin-transfer-status-${transfer.id}`}>
                        <Badge 
                          variant={
                            transfer.status === 'pending' ? 'secondary' :
                            transfer.status === 'approved' ? 'default' : 'destructive'
                          }
                        >
                          {transfer.status}
                        </Badge>
                      </td>
                      <td className="p-2" data-testid={`text-admin-response-date-${transfer.id}`}>
                        {transfer.responseDate ? formatDate(transfer.responseDate) : '-'}
                      </td>
                      <td className="p-2" data-testid={`text-admin-transfer-notes-${transfer.id}`}>
                        {transfer.notes ? (
                          <div className="max-w-xs truncate" title={transfer.notes}>
                            {transfer.notes}
                          </div>
                        ) : '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}