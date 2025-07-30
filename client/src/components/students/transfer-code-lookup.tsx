import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Search, UserCheck, UserX } from "lucide-react";
import type { StudentTransfer, Student, School } from "@shared/schema";

export function TransferCodeLookup() {
  const [isOpen, setIsOpen] = useState(false);
  const [transferCode, setTransferCode] = useState("");
  const [notes, setNotes] = useState("");
  const { toast } = useToast();

  const transferQuery = useQuery<StudentTransfer & { student: Student; fromSchool: School; toSchool?: School }>({
    queryKey: ['/api/student-transfers/code', transferCode],
    enabled: transferCode.length === 8,
    retry: false,
  });

  const approveMutation = useMutation({
    mutationFn: async (data: { transferId: string; approved: boolean; notes?: string }) => {
      return apiRequest(`/api/student-transfers/${data.transferId}/approve`, 'POST', { 
        approved: data.approved, 
        notes: data.notes 
      });
    },
    onSuccess: (_, variables) => {
      toast({
        title: variables.approved ? "Transfer Approved" : "Transfer Rejected",
        description: variables.approved 
          ? "The student has been transferred to your school"
          : "The transfer request has been rejected",
      });
      setIsOpen(false);
      setTransferCode("");
      setNotes("");
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to process transfer request",
        variant: "destructive",
      });
    },
  });

  const handleCodeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (transferCode.length !== 8) {
      toast({
        title: "Invalid Code",
        description: "Transfer codes must be exactly 8 characters",
        variant: "destructive",
      });
      return;
    }
  };

  const handleApprove = (approved: boolean) => {
    if (!transferQuery.data) return;
    
    approveMutation.mutate({
      transferId: transferQuery.data.id,
      approved,
      notes: notes.trim() || undefined,
    });
  };

  const transfer = transferQuery.data;

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button data-testid="button-lookup-transfer">
          <Search className="h-4 w-4 mr-2" />
          Look Up Transfer Code
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>Transfer Code Lookup</DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleCodeSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="transferCode">Transfer Code</Label>
            <Input
              id="transferCode"
              placeholder="Enter 8-character transfer code"
              value={transferCode}
              onChange={(e) => setTransferCode(e.target.value.toUpperCase())}
              maxLength={8}
              className="font-mono"
              data-testid="input-transfer-code"
            />
            <p className="text-sm text-gray-600">
              Enter the 8-character code provided by the sending school
            </p>
          </div>
        </form>

        {transferQuery.isLoading && (
          <div className="text-center py-4">
            <div className="text-sm text-gray-500">Looking up transfer...</div>
          </div>
        )}

        {transferQuery.isError && (
          <div className="text-center py-4">
            <div className="text-sm text-red-600">Transfer code not found</div>
          </div>
        )}

        {transfer && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                Student Transfer Request
                <Badge variant={
                  transfer.status === 'pending' ? 'default' :
                  transfer.status === 'approved' ? 'secondary' : 'destructive'
                }>
                  {transfer.status}
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm font-medium">Student</Label>
                  <div className="text-sm">
                    {transfer.student.firstName} {transfer.student.lastName}
                  </div>
                  <div className="text-xs text-gray-500">
                    ID: {transfer.student.studentId}
                  </div>
                </div>
                <div>
                  <Label className="text-sm font-medium">From School</Label>
                  <div className="text-sm">{transfer.fromSchool.name}</div>
                </div>
              </div>
              
              <div>
                <Label className="text-sm font-medium">Date of Birth</Label>
                <div className="text-sm">
                  {new Date(transfer.student.dateOfBirth).toLocaleDateString()}
                </div>
              </div>
              
              {transfer.reason && (
                <div>
                  <Label className="text-sm font-medium">Reason for Transfer</Label>
                  <div className="text-sm">{transfer.reason}</div>
                </div>
              )}
              
              <div>
                <Label className="text-sm font-medium">Request Date</Label>
                <div className="text-sm">
                  {new Date(transfer.requestDate).toLocaleDateString()}
                </div>
              </div>

              {transfer.status === 'pending' && (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="notes">Response Notes (Optional)</Label>
                    <Textarea
                      id="notes"
                      placeholder="Add any notes about this transfer decision..."
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      rows={2}
                      data-testid="textarea-transfer-notes"
                    />
                  </div>
                  
                  <div className="flex justify-end space-x-2">
                    <Button
                      variant="outline"
                      onClick={() => handleApprove(false)}
                      disabled={approveMutation.isPending}
                      data-testid="button-reject-transfer"
                    >
                      <UserX className="h-4 w-4 mr-2" />
                      Reject Transfer
                    </Button>
                    <Button
                      onClick={() => handleApprove(true)}
                      disabled={approveMutation.isPending}
                      data-testid="button-approve-transfer"
                    >
                      <UserCheck className="h-4 w-4 mr-2" />
                      Approve Transfer
                    </Button>
                  </div>
                </div>
              )}

              {transfer.status !== 'pending' && (
                <div className="p-3 bg-gray-50 rounded">
                  <div className="text-sm">
                    <strong>Status:</strong> {transfer.status === 'approved' ? 'Approved' : 'Rejected'}
                  </div>
                  {transfer.responseDate && (
                    <div className="text-sm">
                      <strong>Response Date:</strong> {new Date(transfer.responseDate).toLocaleDateString()}
                    </div>
                  )}
                  {transfer.notes && (
                    <div className="text-sm">
                      <strong>Notes:</strong> {transfer.notes}
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </DialogContent>
    </Dialog>
  );
}