import { useState, useMemo } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/authUtils";
import { CheckCircle, XCircle, Clock, CreditCard, Building2, Calendar, Search, Filter, ArrowUpDown, ArrowUp, ArrowDown } from "lucide-react";
import { format, parseISO } from "date-fns";
import type { Payment, Timetable, School } from "@shared/schema";

interface PaymentWithDetails extends Payment {
  timetable?: Timetable & { school?: School };
}

type SortField = "paymentDate" | "amount" | "school" | "status";
type SortDirection = "asc" | "desc";

export default function PaymentManagement() {
  const [rejectingPayment, setRejectingPayment] = useState<string | null>(null);
  const [rejectNotes, setRejectNotes] = useState("");
  const [viewMode, setViewMode] = useState<"pending" | "all">("pending");
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [schoolFilter, setSchoolFilter] = useState<string>("all");
  const [sortField, setSortField] = useState<SortField>("paymentDate");
  const [sortDirection, setSortDirection] = useState<SortDirection>("desc");
  const { toast } = useToast();

  const { data: pendingPayments = [], isLoading: pendingLoading } = useQuery<PaymentWithDetails[]>({
    queryKey: ["/api/admin/pending-payments"],
    retry: false,
  });

  const { data: allPayments = [], isLoading: allLoading } = useQuery<PaymentWithDetails[]>({
    queryKey: ["/api/admin/all-payments"],
    retry: false,
    enabled: viewMode === "all",
  });

  const isLoading = viewMode === "pending" ? pendingLoading : allLoading;
  const payments = viewMode === "pending" ? pendingPayments : allPayments;

  // Get unique schools for filter dropdown
  const uniqueSchools = useMemo(() => {
    const schools = new Map();
    payments.forEach(payment => {
      if (payment.timetable?.school) {
        schools.set(payment.timetable.school.id, payment.timetable.school.name);
      }
    });
    return Array.from(schools.entries()).map(([id, name]) => ({ id, name }));
  }, [payments]);

  // Filter and sort payments
  const filteredAndSortedPayments = useMemo(() => {
    let filtered = payments.filter(payment => {
      // Search filter
      if (searchTerm) {
        const searchLower = searchTerm.toLowerCase();
        const matchesSearch = 
          payment.timetable?.school?.name?.toLowerCase().includes(searchLower) ||
          payment.timetable?.name?.toLowerCase().includes(searchLower) ||
          payment.paymentReference?.toLowerCase().includes(searchLower);
        if (!matchesSearch) return false;
      }

      // Status filter
      if (statusFilter !== "all" && payment.status !== statusFilter) {
        return false;
      }

      // School filter
      if (schoolFilter !== "all" && payment.timetable?.school?.id !== schoolFilter) {
        return false;
      }

      return true;
    });

    // Sort payments
    filtered.sort((a, b) => {
      let aValue: any, bValue: any;

      switch (sortField) {
        case "paymentDate":
          aValue = new Date(a.paymentDate);
          bValue = new Date(b.paymentDate);
          break;
        case "amount":
          aValue = a.amount;
          bValue = b.amount;
          break;
        case "school":
          aValue = a.timetable?.school?.name || "";
          bValue = b.timetable?.school?.name || "";
          break;
        case "status":
          aValue = a.status;
          bValue = b.status;
          break;
        default:
          return 0;
      }

      if (aValue < bValue) return sortDirection === "asc" ? -1 : 1;
      if (aValue > bValue) return sortDirection === "asc" ? 1 : -1;
      return 0;
    });

    return filtered;
  }, [payments, searchTerm, statusFilter, schoolFilter, sortField, sortDirection]);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDirection("asc");
    }
  };

  const getSortIcon = (field: SortField) => {
    if (sortField !== field) {
      return <ArrowUpDown className="h-4 w-4" />;
    }
    return sortDirection === "asc" ? <ArrowUp className="h-4 w-4" /> : <ArrowDown className="h-4 w-4" />;
  };

  const confirmPaymentMutation = useMutation({
    mutationFn: async (paymentId: string) => {
      await apiRequest("POST", `/api/payments/${paymentId}/confirm`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/pending-payments"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/all-payments"] });
      toast({
        title: "Success",
        description: "Payment confirmed successfully",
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
        description: "Failed to confirm payment",
        variant: "destructive",
      });
    },
  });

  const rejectPaymentMutation = useMutation({
    mutationFn: async ({ paymentId, notes }: { paymentId: string; notes?: string }) => {
      await apiRequest("POST", `/api/payments/${paymentId}/reject`, { notes });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/pending-payments"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/all-payments"] });
      setRejectingPayment(null);
      setRejectNotes("");
      toast({
        title: "Success",
        description: "Payment rejected successfully",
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
        description: "Failed to reject payment",
        variant: "destructive",
      });
    },
  });

  const formatCurrency = (cents: number) => {
    return new Intl.NumberFormat("en-GB", {
      style: "currency",
      currency: "GBP",
    }).format(cents / 100);
  };

  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case "pending":
        return "bg-yellow-100 text-yellow-800 border-yellow-200";
      case "confirmed":
        return "bg-green-100 text-green-800 border-green-200";
      case "rejected":
        return "bg-red-100 text-red-800 border-red-200";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "pending":
        return <Clock className="h-4 w-4" />;
      case "confirmed":
        return <CheckCircle className="h-4 w-4" />;
      case "rejected":
        return <XCircle className="h-4 w-4" />;
      default:
        return <Clock className="h-4 w-4" />;
    }
  };

  const handleRejectSubmit = () => {
    if (rejectingPayment) {
      rejectPaymentMutation.mutate({
        paymentId: rejectingPayment,
        notes: rejectNotes,
      });
    }
  };

  if (isLoading) {
    return (
      <div className="container mx-auto py-8">
        <div className="flex items-center justify-center h-64">
          <div className="text-lg">Loading pending payments...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Payment Management</h1>
          <p className="text-gray-600">Review and manage all payment submissions</p>
        </div>
        <div className="flex items-center space-x-2">
          <Button
            variant={viewMode === "pending" ? "default" : "outline"}
            onClick={() => setViewMode("pending")}
            data-testid="button-view-pending"
          >
            Pending Only
          </Button>
          <Button
            variant={viewMode === "all" ? "default" : "outline"}
            onClick={() => setViewMode("all")}
            data-testid="button-view-all"
          >
            All Payments
          </Button>
        </div>
      </div>

      {/* Filters */}
      {viewMode === "all" && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Filter className="h-5 w-5 mr-2" />
              Filters & Search
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <Label className="text-sm font-medium text-gray-700 mb-2 block">Search</Label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    placeholder="Search schools, timetables, references..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                    data-testid="input-search"
                  />
                </div>
              </div>
              <div>
                <Label className="text-sm font-medium text-gray-700 mb-2 block">Status</Label>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger data-testid="filter-status">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Statuses</SelectItem>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="confirmed">Confirmed</SelectItem>
                    <SelectItem value="rejected">Rejected</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-sm font-medium text-gray-700 mb-2 block">School</Label>
                <Select value={schoolFilter} onValueChange={setSchoolFilter}>
                  <SelectTrigger data-testid="filter-school">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Schools</SelectItem>
                    {uniqueSchools.map((school) => (
                      <SelectItem key={school.id} value={school.id}>
                        {school.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-sm font-medium text-gray-700 mb-2 block">Sort By</Label>
                <div className="flex space-x-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleSort("paymentDate")}
                    className="flex-1"
                    data-testid="sort-date"
                  >
                    Date {getSortIcon("paymentDate")}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleSort("amount")}
                    className="flex-1"
                    data-testid="sort-amount"
                  >
                    Amount {getSortIcon("amount")}
                  </Button>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center text-sm font-medium">
              <Clock className="h-4 w-4 mr-2" />
              {viewMode === "pending" ? "Pending Approval" : "Total Payments"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {viewMode === "pending" ? pendingPayments.length : filteredAndSortedPayments.length}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center text-sm font-medium">
              <CreditCard className="h-4 w-4 mr-2" />
              Total Amount
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatCurrency((viewMode === "pending" ? pendingPayments : filteredAndSortedPayments).reduce((sum, payment) => sum + payment.amount, 0))}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center text-sm font-medium">
              <Building2 className="h-4 w-4 mr-2" />
              Schools
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {new Set((viewMode === "pending" ? pendingPayments : filteredAndSortedPayments).map(p => p.timetable?.school?.id)).size}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Payments List */}
      <Card>
        <CardHeader>
          <CardTitle>{viewMode === "pending" ? "Pending Payments" : "All Payments"}</CardTitle>
        </CardHeader>
        <CardContent>
          {(viewMode === "pending" ? pendingPayments : filteredAndSortedPayments).length === 0 ? (
            <div className="text-center py-8">
              <p className="text-gray-500">{viewMode === "pending" ? "No pending payments" : "No payments found"}</p>
              <p className="text-sm text-gray-400 mt-2">
                {viewMode === "pending" ? "All payments have been processed" : "Try adjusting your filters"}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {(viewMode === "pending" ? pendingPayments : filteredAndSortedPayments).map((payment) => (
                <div
                  key={payment.id}
                  className="border border-gray-200 rounded-lg p-4"
                  data-testid={`payment-${payment.id}`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1 space-y-2">
                      <div className="flex items-center space-x-4">
                        <div>
                          <p className="font-semibold text-xl">{formatCurrency(payment.amount)}</p>
                          <p className="text-sm text-gray-600">
                            <Calendar className="h-4 w-4 inline mr-1" />
                            {format(parseISO(payment.paymentDate), 'dd/MM/yyyy')}
                          </p>
                        </div>
                        {payment.timetable?.school && (
                          <div>
                            <p className="text-sm font-medium">
                              <Building2 className="h-4 w-4 inline mr-1" />
                              {payment.timetable.school.name}
                            </p>
                            <p className="text-sm text-gray-600">{payment.timetable.name}</p>
                          </div>
                        )}
                        <div>
                          <Badge className={getStatusBadgeClass(payment.status)}>
                            {getStatusIcon(payment.status)}
                            <span className="ml-1 capitalize">{payment.status}</span>
                          </Badge>
                        </div>
                      </div>
                      
                      {payment.paymentMethod && (
                        <div className="flex items-center space-x-2 text-sm text-gray-600">
                          <CreditCard className="h-4 w-4" />
                          <span className="capitalize">{payment.paymentMethod.replace('_', ' ')}</span>
                          {payment.paymentReference && (
                            <span className="font-mono bg-gray-100 px-2 py-1 rounded">
                              {payment.paymentReference}
                            </span>
                          )}
                        </div>
                      )}
                      
                      {payment.notes && (
                        <div className="text-sm text-gray-600">
                          <strong>Notes:</strong> {payment.notes}
                        </div>
                      )}
                      {payment.status === "confirmed" && payment.confirmedAt && (
                        <div className="text-sm text-green-600">
                          <strong>Confirmed:</strong> {format(parseISO(payment.confirmedAt), 'dd/MM/yyyy HH:mm')}
                        </div>
                      )}
                    </div>
                    
                    {payment.status === "pending" && (
                      <div className="flex items-center space-x-2">
                        <Button
                          size="sm"
                          onClick={() => confirmPaymentMutation.mutate(payment.id)}
                          disabled={confirmPaymentMutation.isPending}
                          data-testid={`button-confirm-${payment.id}`}
                          className="bg-green-600 hover:bg-green-700"
                        >
                          <CheckCircle className="h-4 w-4 mr-1" />
                          Confirm
                        </Button>
                        <Dialog>
                          <DialogTrigger asChild>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setRejectingPayment(payment.id);
                                setRejectNotes("");
                              }}
                              data-testid={`button-reject-${payment.id}`}
                              className="text-red-600 hover:bg-red-50"
                            >
                              <XCircle className="h-4 w-4 mr-1" />
                              Reject
                            </Button>
                          </DialogTrigger>
                          <DialogContent>
                          <DialogHeader>
                            <DialogTitle>Reject Payment</DialogTitle>
                          </DialogHeader>
                          <div className="space-y-4">
                            <p className="text-sm text-gray-600">
                              Are you sure you want to reject this payment of {formatCurrency(payment.amount)}?
                            </p>
                            <div>
                              <Label htmlFor="reject-notes">Rejection Notes (Optional)</Label>
                              <Textarea
                                id="reject-notes"
                                placeholder="Reason for rejection..."
                                value={rejectNotes}
                                onChange={(e) => setRejectNotes(e.target.value)}
                                data-testid="textarea-reject-notes"
                              />
                            </div>
                            <div className="flex justify-end space-x-2">
                              <Button
                                variant="outline"
                                onClick={() => {
                                  setRejectingPayment(null);
                                  setRejectNotes("");
                                }}
                              >
                                Cancel
                              </Button>
                              <Button
                                variant="destructive"
                                onClick={handleRejectSubmit}
                                disabled={rejectPaymentMutation.isPending}
                                data-testid="button-confirm-reject"
                              >
                                {rejectPaymentMutation.isPending ? "Rejecting..." : "Reject Payment"}
                              </Button>
                            </div>
                          </div>
                          </DialogContent>
                        </Dialog>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}