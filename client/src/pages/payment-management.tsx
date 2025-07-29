import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/authUtils";
import { CheckCircle, XCircle, Clock, CreditCard, Building2, Calendar } from "lucide-react";
import { format, parseISO } from "date-fns";
import type { Payment, Timetable, School } from "@shared/schema";

interface PaymentWithDetails extends Payment {
  timetable?: Timetable & { school?: School };
}

export default function PaymentManagement() {
  const [rejectingPayment, setRejectingPayment] = useState<string | null>(null);
  const [rejectNotes, setRejectNotes] = useState("");
  const { toast } = useToast();

  const { data: pendingPayments = [], isLoading } = useQuery<PaymentWithDetails[]>({
    queryKey: ["/api/admin/pending-payments"],
    retry: false,
  });

  const confirmPaymentMutation = useMutation({
    mutationFn: async (paymentId: string) => {
      await apiRequest("POST", `/api/payments/${paymentId}/confirm`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/pending-payments"] });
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
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Payment Management</h1>
        <p className="text-gray-600">Review and approve pending bank transfer payments</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center text-sm font-medium">
              <Clock className="h-4 w-4 mr-2" />
              Pending Approval
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{pendingPayments.length}</div>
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
              {formatCurrency(pendingPayments.reduce((sum, payment) => sum + payment.amount, 0))}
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
              {new Set(pendingPayments.map(p => p.timetable?.school?.id)).size}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Pending Payments List */}
      <Card>
        <CardHeader>
          <CardTitle>Pending Payments</CardTitle>
        </CardHeader>
        <CardContent>
          {pendingPayments.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-gray-500">No pending payments</p>
              <p className="text-sm text-gray-400 mt-2">
                All payments have been processed
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {pendingPayments.map((payment) => (
                <div
                  key={payment.id}
                  className="border border-gray-200 rounded-lg p-4"
                  data-testid={`pending-payment-${payment.id}`}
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
                            <p className="text-sm text-gray-600">
                              Timetable: {payment.timetable.name}
                            </p>
                          </div>
                        )}
                      </div>
                      
                      <div className="flex items-center space-x-4">
                        {payment.paymentMethod && (
                          <Badge variant="outline" className="capitalize">
                            {payment.paymentMethod.replace('_', ' ')}
                          </Badge>
                        )}
                        {payment.paymentReference && (
                          <div className="px-2 py-1 bg-blue-50 rounded border border-blue-200">
                            <p className="text-sm font-mono text-blue-800">
                              <strong>Ref:</strong> {payment.paymentReference}
                            </p>
                          </div>
                        )}
                      </div>
                      
                      {payment.notes && (
                        <div>
                          <p className="text-sm text-gray-600">
                            <strong>Notes:</strong> {payment.notes}
                          </p>
                        </div>
                      )}
                    </div>
                    
                    <div className="flex items-center space-x-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => confirmPaymentMutation.mutate(payment.id)}
                        disabled={confirmPaymentMutation.isPending}
                        data-testid={`button-confirm-${payment.id}`}
                        className="text-green-600 hover:bg-green-50"
                      >
                        <CheckCircle className="h-4 w-4 mr-2" />
                        Confirm
                      </Button>
                      
                      <Dialog open={rejectingPayment === payment.id} onOpenChange={(open) => {
                        if (!open) {
                          setRejectingPayment(null);
                          setRejectNotes("");
                        }
                      }}>
                        <DialogTrigger asChild>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setRejectingPayment(payment.id)}
                            data-testid={`button-reject-${payment.id}`}
                            className="text-red-600 hover:bg-red-50"
                          >
                            <XCircle className="h-4 w-4 mr-2" />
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