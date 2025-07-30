import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { ArrowRightLeft } from "lucide-react";
import { isUnauthorizedError } from "@/lib/authUtils";
import type { Student } from "@shared/schema";

interface TransferStudentDialogProps {
  student: Student;
  trigger?: React.ReactNode;
}

export function TransferStudentDialog({ student, trigger }: TransferStudentDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [reason, setReason] = useState("");
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const transferMutation = useMutation({
    mutationFn: async (data: { studentId: string; reason: string }) => {
      console.log('Making transfer request with data:', data);
      return apiRequest('/api/student-transfers', 'POST', data);
    },
    onSuccess: async (response: Response) => {
      const transfer = await response.json();
      toast({
        title: "Transfer Request Created",
        description: `Transfer code: ${transfer.transferCode}. Share this code with the destination school.`,
      });
      setIsOpen(false);
      setReason("");
      queryClient.invalidateQueries({ queryKey: ['/api/students'] });
    },
    onError: (error) => {
      console.error('Transfer creation error:', error);
      console.error('Error details:', {
        message: error.message,
        stack: error.stack,
        cause: error.cause
      });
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
        description: error.message || "Failed to create transfer request",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason.trim()) {
      toast({
        title: "Error",
        description: "Please provide a reason for the transfer",
        variant: "destructive",
      });
      return;
    }
    
    transferMutation.mutate({
      studentId: student.id,
      reason: reason.trim(),
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button 
            variant="outline" 
            size="sm"
            data-testid={`button-transfer-${student.id}`}
          >
            <ArrowRightLeft className="h-4 w-4 mr-2" />
            Transfer
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Transfer Student</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label>Student</Label>
            <Input 
              value={`${student.firstName} ${student.lastName} (${student.studentId})`}
              disabled
              data-testid="input-student-info"
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="reason">Reason for Transfer *</Label>
            <Textarea
              id="reason"
              placeholder="Please provide a reason for this transfer request..."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={3}
              data-testid="textarea-transfer-reason"
            />
          </div>
          
          <div className="flex justify-end space-x-2">
            <Button 
              type="button" 
              variant="outline" 
              onClick={() => setIsOpen(false)}
              data-testid="button-cancel-transfer"
            >
              Cancel
            </Button>
            <Button 
              type="submit" 
              disabled={transferMutation.isPending || !reason.trim()}
              data-testid="button-submit-transfer"
            >
              {transferMutation.isPending ? "Creating..." : "Create Transfer"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}