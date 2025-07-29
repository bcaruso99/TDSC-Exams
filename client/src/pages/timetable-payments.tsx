import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useParams, Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/authUtils";
import { ArrowLeft, Plus, Trash2, CreditCard, Receipt, DollarSign, CheckCircle, XCircle, Clock } from "lucide-react";
import { format, parseISO } from "date-fns";
import { z } from "zod";
import type { Payment } from "@shared/schema";
import { useAuth } from "@/hooks/useAuth";
import StripePaymentWrapper from "@/components/stripe-payment-wrapper";

const createPaymentSchema = z.object({
  amount: z.number().min(1, "Amount must be greater than 0"),
  paymentMethod: z.string().min(1, "Payment method is required"),
  paymentReference: z.string().max(18, "Payment reference must be 18 characters or less").optional(),
  paymentDate: z.string(),
  notes: z.string().optional(),
}).refine((data) => {
  // Require payment reference for bank transfers
  if (data.paymentMethod === "bank_transfer" && !data.paymentReference) {
    return false;
  }
  return true;
}, {
  message: "Payment reference is required for bank transfers",
  path: ["paymentReference"],
});

type CreatePaymentForm = z.infer<typeof createPaymentSchema>;

interface TimetableBalance {
  totalFees: number;
  totalPaid: number;
  balance: number;
}

export default function TimetablePayments() {
  const { id } = useParams();
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isCardPaymentMode, setIsCardPaymentMode] = useState(false);
  const { toast } = useToast();
  const { user } = useAuth();
  
  const isSystemAdmin = user?.role === "system_admin";

  const { data: payments = [], isLoading: paymentsLoading } = useQuery<Payment[]>({
    queryKey: [`/api/timetables/${id}/payments`],
    retry: false,
  });

  const { data: timetable } = useQuery<{ id: string; name: string }>({
    queryKey: [`/api/timetables/${id}`],
    retry: false,
  });

  const { data: balance, isLoading: balanceLoading } = useQuery<TimetableBalance>({
    queryKey: [`/api/timetables/${id}/balance`],
    retry: false,
  });

  const { data: bankDetails } = useQuery<{ bankName: string; accountName: string; accountNumber: string; sortCode: string } | null>({
    queryKey: ["/api/bank-details/active"],
    retry: false,
  });

  const form = useForm<CreatePaymentForm>({
    resolver: zodResolver(createPaymentSchema),
    defaultValues: {
      amount: 0,
      paymentMethod: "",
      paymentReference: "",
      paymentDate: new Date().toISOString().split('T')[0],
      notes: "",
    },
  });

  // Auto-populate reference when bank transfer dialog opens
  useEffect(() => {
    // Update reference field when bank transfer dialog is opened
    if (isCreateDialogOpen && timetable && id) {
      // Create 18-character max reference: shortened name + ID suffix
      let shortName = timetable.name ? timetable.name.substring(0, 10) : "TT";
      const idSuffix = id.slice(-6);
      const friendlyRef = `${shortName}-${idSuffix}`.substring(0, 18);
      form.setValue("paymentReference", friendlyRef);
      form.setValue("paymentMethod", "bank_transfer");
    }
  }, [isCreateDialogOpen, timetable, id, form]);

  // Update default amount when balance changes
  useEffect(() => {
    if (balance?.balance) {
      const balanceAmount = balance.balance > 0 ? balance.balance / 100 : 0;
      form.setValue("amount", balanceAmount);
    }
  }, [balance, form]);

  const createPaymentMutation = useMutation({
    mutationFn: async (data: CreatePaymentForm) => {
      const res = await apiRequest("POST", `/api/timetables/${id}/payments`, {
        ...data,
        paymentMethod: "bank_transfer", // Bank transfer only in this form
        amount: Math.round(data.amount * 100), // Convert to cents
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/timetables/${id}/payments`] });
      queryClient.invalidateQueries({ queryKey: [`/api/timetables/${id}/balance`] });
      setIsCreateDialogOpen(false);
      form.reset();
      toast({
        title: "Success",
        description: "Payment recorded successfully",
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
        description: error.message || "Failed to create payment",
        variant: "destructive",
      });
    },
  });



  const confirmPaymentMutation = useMutation({
    mutationFn: async (paymentId: string) => {
      await apiRequest("POST", `/api/payments/${paymentId}/confirm`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/timetables/${id}/payments`] });
      queryClient.invalidateQueries({ queryKey: [`/api/timetables/${id}/balance`] });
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
      queryClient.invalidateQueries({ queryKey: [`/api/timetables/${id}/payments`] });
      queryClient.invalidateQueries({ queryKey: [`/api/timetables/${id}/balance`] });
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

  const onSubmit = (data: CreatePaymentForm) => {
    createPaymentMutation.mutate(data);
  };

  const getPaymentStatusBadge = (status: string) => {
    switch (status) {
      case "confirmed":
        return (
          <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800 border border-green-200">
            <CheckCircle className="h-3 w-3 mr-1" />
            Confirmed
          </span>
        );
      case "rejected":
        return (
          <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800 border border-red-200">
            <XCircle className="h-3 w-3 mr-1" />
            Rejected
          </span>
        );
      case "pending":
      default:
        return (
          <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800 border border-yellow-200">
            <Clock className="h-3 w-3 mr-1" />
            Pending Approval
          </span>
        );
    }
  };

  const formatCurrency = (cents: number) => {
    return new Intl.NumberFormat("en-GB", {
      style: "currency",
      currency: "GBP",
    }).format(cents / 100);
  };

  if (paymentsLoading || balanceLoading) {
    return (
      <div className="container mx-auto py-8">
        <div className="flex items-center justify-center h-64">
          <div className="text-lg">Loading payments...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 space-y-6">
      {/* Header */}
      <div className="space-y-4">
        <div className="flex items-center space-x-4">
          <Link href="/timetables">
            <Button variant="outline" size="sm">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Timetables
            </Button>
          </Link>
        </div>
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Timetable Payments</h1>
            <p className="text-gray-600">Manage payments for this examination timetable</p>
          </div>
          {balance && balance.balance > 0 ? (
            <div className="flex flex-col sm:flex-row gap-2">
            <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" data-testid="button-bank-payment">
                  <Receipt className="h-4 w-4 mr-2" />
                  Bank Transfer
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Bank Transfer Payment</DialogTitle>
                </DialogHeader>
                
                {/* Bank Details Section */}
                {bankDetails ? (
                  <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg mb-4" data-testid="bank-details-info">
                    <h3 className="font-medium text-blue-900 mb-3">Bank Transfer Details</h3>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-blue-800 font-medium">Bank:</span>
                        <span className="text-blue-900" data-testid="bank-name">{bankDetails.bankName}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-blue-800 font-medium">Account Name:</span>
                        <span className="text-blue-900" data-testid="account-name">{bankDetails.accountName}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-blue-800 font-medium">Sort Code:</span>
                        <span className="text-blue-900 font-mono" data-testid="sort-code">{bankDetails.sortCode}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-blue-800 font-medium">Account Number:</span>
                        <span className="text-blue-900 font-mono" data-testid="account-number">{bankDetails.accountNumber}</span>
                      </div>
                      <div className="mt-3 p-2 bg-white border border-blue-200 rounded">
                        <div className="flex justify-between">
                          <span className="text-blue-800 font-medium">Payment Reference:</span>
                          <span className="text-blue-900 font-mono" data-testid="payment-reference-display">
                            {form.watch("paymentReference") || "Will be auto-generated"}
                          </span>
                        </div>
                      </div>
                      <p className="text-xs text-blue-700 mt-2">
                        Please use the exact payment reference shown above when making your bank transfer.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg mb-4">
                    <p className="text-yellow-800 text-sm">
                      Bank details are not currently configured. Please contact support for payment instructions.
                    </p>
                  </div>
                )}
                
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                    <FormField
                      control={form.control}
                      name="amount"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Amount (£)</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              step="0.01"
                              placeholder="0.00"
                              {...field}
                              readOnly
                              className="bg-gray-50"
                              data-testid="input-amount"
                            />
                          </FormControl>
                          <p className="text-sm text-blue-600">
                            Payment amount is automatically set to the outstanding balance
                          </p>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="paymentReference"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>
                            Payment Reference <span className="text-red-500 ml-1">*</span>
                          </FormLabel>
                          <FormControl>
                            <Input
                              placeholder="Bank reference number (auto-populated)"
                              {...field}
                              data-testid="input-payment-reference"
                              readOnly
                              className="bg-gray-50"
                              maxLength={18}
                            />
                          </FormControl>
                          <p className="text-sm text-blue-600">
                            Bank transfers require administrator approval before appearing in balance calculations. 
                            Reference is auto-generated from timetable details (max 18 characters).
                          </p>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="paymentDate"
                      render={({ field }) => (
                    <FormItem>
                      <FormLabel>Payment Date</FormLabel>
                      <FormControl>
                        <Input
                          type="date"
                          {...field}
                          data-testid="input-payment-date"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="notes"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Notes</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Optional notes about this payment"
                          {...field}
                          data-testid="textarea-notes"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="flex justify-end space-x-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setIsCreateDialogOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={createPaymentMutation.isPending}
                    data-testid="button-submit-payment"
                  >
                    {createPaymentMutation.isPending ? "Recording..." : "Record Payment"}
                  </Button>
                </div>
                  </form>
                </Form>
              </DialogContent>
            </Dialog>
            <Button 
              onClick={() => setIsCardPaymentMode(true)}
              data-testid="button-card-payment"
            >
              <CreditCard className="h-4 w-4 mr-2" />
              Pay by Card
            </Button>
          </div>
          ) : (
            <div className="text-sm text-gray-500">
              No outstanding balance
            </div>
          )}
        </div>
      </div>

      {/* Balance Summary */}
      {balance && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center text-sm font-medium">
                <Receipt className="h-4 w-4 mr-2" />
                Total Fees
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{formatCurrency(balance.totalFees)}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center text-sm font-medium">
                <CreditCard className="h-4 w-4 mr-2" />
                Total Paid
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">{formatCurrency(balance.totalPaid)}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center text-sm font-medium">
                <DollarSign className="h-4 w-4 mr-2" />
                Outstanding Balance
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className={`text-2xl font-bold ${balance.balance > 0 ? 'text-red-600' : 'text-green-600'}`}>
                {formatCurrency(balance.balance)}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Card Payment Interface */}
      {isCardPaymentMode && balance && balance.balance > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span className="flex items-center">
                <CreditCard className="h-5 w-5 mr-2" />
                Pay by Card
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsCardPaymentMode(false)}
              >
                Cancel
              </Button>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="p-4 bg-blue-50 rounded-lg">
                <p className="text-sm text-blue-800 font-medium">
                  Payment Amount: {formatCurrency(balance.balance)}
                </p>
                <p className="text-xs text-blue-600 mt-1">
                  Card payments are processed immediately and will appear in your payment history once confirmed.
                </p>
              </div>
              <StripePaymentWrapper
                amount={balance.balance}
                timetableId={id!}
                onPaymentSuccess={() => {
                  setIsCardPaymentMode(false);
                  toast({
                    title: "Payment Successful",
                    description: "Your card payment has been processed successfully.",
                  });
                  // Refresh the data
                  queryClient.invalidateQueries({ queryKey: [`/api/timetables/${id}/payments`] });
                  queryClient.invalidateQueries({ queryKey: [`/api/timetables/${id}/balance`] });
                }}
                onPaymentError={(error) => {
                  toast({
                    title: "Payment Failed",
                    description: error || "There was an error processing your payment.",
                    variant: "destructive",
                  });
                }}
              />
            </div>
          </CardContent>
        </Card>
      )}

      {/* Payments List */}
      <Card>
        <CardHeader>
          <CardTitle>Payment History</CardTitle>
        </CardHeader>
        <CardContent>
          {payments.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-gray-500">No payments recorded yet</p>
              <p className="text-sm text-gray-400 mt-2">
                Click "Make Payment" to add your first payment
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {payments.map((payment) => (
                <div
                  key={payment.id}
                  className="flex items-center justify-between p-4 border border-gray-200 rounded-lg"
                  data-testid={`payment-${payment.id}`}
                >
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-4">
                        <div>
                          <p className="font-semibold text-lg">{formatCurrency(payment.amount)}</p>
                          <p className="text-sm text-gray-600">
                            {format(parseISO(payment.paymentDate), 'dd/MM/yyyy')}
                          </p>
                        </div>
                        <div>
                          {payment.paymentMethod && (
                            <p className="text-sm font-medium capitalize">
                              {payment.paymentMethod.replace('_', ' ')}
                            </p>
                          )}
                          {payment.paymentReference && (
                            <p className="text-sm text-gray-600">Ref: {payment.paymentReference}</p>
                          )}
                        </div>
                        {payment.notes && (
                          <div>
                            <p className="text-sm text-gray-600">{payment.notes}</p>
                          </div>
                        )}
                      </div>
                      <div className="flex items-center space-x-2">
                        {getPaymentStatusBadge(payment.status || "pending")}
                        {isSystemAdmin && payment.status === "pending" && (
                          <div className="flex space-x-1">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => confirmPaymentMutation.mutate(payment.id)}
                              disabled={confirmPaymentMutation.isPending}
                              data-testid={`button-confirm-${payment.id}`}
                              className="text-green-600 hover:bg-green-50"
                            >
                              <CheckCircle className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => rejectPaymentMutation.mutate({ paymentId: payment.id })}
                              disabled={rejectPaymentMutation.isPending}
                              data-testid={`button-reject-${payment.id}`}
                              className="text-red-600 hover:bg-red-50"
                            >
                              <XCircle className="h-4 w-4" />
                            </Button>
                          </div>
                        )}
                      </div>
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