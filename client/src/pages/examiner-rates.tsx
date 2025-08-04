import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { PoundSterling, Phone, Award, Edit, User } from "lucide-react";

interface ExaminerUser {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  dailyRate?: number;
  specializations?: string[];
  isExaminerActive?: boolean;
}

const examinerRateSchema = z.object({
  dailyRate: z.string().min(1, "Daily rate is required"),
  phone: z.string().optional(),
  specializations: z.string().optional(),
});

type ExaminerRateFormData = z.infer<typeof examinerRateSchema>;

export default function ExaminerRates() {
  const [editingExaminer, setEditingExaminer] = useState<ExaminerUser | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: examinerRates = [], isLoading } = useQuery<ExaminerUser[]>({
    queryKey: ["/api/examiner-rates"],
  });

  const form = useForm<ExaminerRateFormData>({
    resolver: zodResolver(examinerRateSchema),
    defaultValues: {
      dailyRate: "",
      phone: "",
      specializations: "",
    },
  });

  const updateRateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: ExaminerRateFormData }) => {
      const examinerData = {
        ...data,
        specializations: data.specializations 
          ? data.specializations.split(',').map(s => s.trim()).filter(s => s.length > 0)
          : [],
        dailyRate: parseFloat(data.dailyRate) * 100, // Convert pounds to pence
      };
      return apiRequest(`/api/examiner-rates/${id}`, "PATCH", examinerData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/examiner-rates"] });
      setIsDialogOpen(false);
      setEditingExaminer(null);
      form.reset();
      toast({
        title: "Success",
        description: "Examiner rate updated successfully",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update examiner rate",
        variant: "destructive",
      });
    },
  });

  const handleEdit = (examiner: ExaminerUser) => {
    setEditingExaminer(examiner);
    form.reset({
      dailyRate: examiner.dailyRate ? (examiner.dailyRate / 100).toString() : "",
      phone: examiner.phone || "",
      specializations: examiner.specializations?.join(', ') || "",
    });
    setIsDialogOpen(true);
  };

  const onSubmit = (data: ExaminerRateFormData) => {
    if (editingExaminer) {
      updateRateMutation.mutate({ id: editingExaminer.id, data });
    }
  };

  const formatCurrency = (amountInPence: number) => {
    return new Intl.NumberFormat('en-GB', {
      style: 'currency',
      currency: 'GBP',
    }).format(amountInPence / 100);
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Examiner Rates</h1>
            <p className="text-muted-foreground">Manage daily rates and details for examiners</p>
          </div>
        </div>
        <Card>
          <CardContent className="flex items-center justify-center py-10">
            <div className="text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
              <p className="text-muted-foreground">Loading examiner rates...</p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold" data-testid="text-page-title">Examiner Rates</h1>
          <p className="text-muted-foreground">Manage daily rates and details for examiners</p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="secondary" className="text-sm">
            {examinerRates.length} Examiner{examinerRates.length === 1 ? '' : 's'}
          </Badge>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <PoundSterling className="h-5 w-5 mr-2" />
            Examiner Daily Rates
          </CardTitle>
          <CardDescription>
            Set daily rates and contact information for examiners. Only system administrators can modify these rates.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {examinerRates.length === 0 ? (
            <div className="text-center py-8">
              <User className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              <h3 className="text-lg font-medium mb-2">No Examiners Found</h3>
              <p className="text-muted-foreground">
                No users have been assigned examiner roles yet.
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Examiner</TableHead>
                  <TableHead>Contact</TableHead>
                  <TableHead>Daily Rate</TableHead>
                  <TableHead>Specializations</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-[100px]">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {examinerRates.map((examiner) => (
                  <TableRow key={examiner.id} data-testid={`row-examiner-${examiner.id}`}>
                    <TableCell>
                      <div>
                        <div className="font-medium" data-testid={`text-examiner-name-${examiner.id}`}>
                          {examiner.firstName} {examiner.lastName}
                        </div>
                        <div className="text-sm text-muted-foreground" data-testid={`text-examiner-email-${examiner.id}`}>
                          {examiner.email}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="text-sm">
                        {examiner.phone ? (
                          <div className="flex items-center" data-testid={`text-examiner-phone-${examiner.id}`}>
                            <Phone className="h-3 w-3 mr-1" />
                            {examiner.phone}
                          </div>
                        ) : (
                          <span className="text-muted-foreground">No phone set</span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      {examiner.dailyRate ? (
                        <div className="font-medium" data-testid={`text-examiner-rate-${examiner.id}`}>
                          {formatCurrency(examiner.dailyRate)}
                        </div>
                      ) : (
                        <span className="text-muted-foreground">Rate not set</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {examiner.specializations && examiner.specializations.length > 0 ? (
                        <div className="flex gap-1 flex-wrap">
                          {examiner.specializations.map((spec, idx) => (
                            <Badge key={idx} variant="outline" className="text-xs">
                              {spec}
                            </Badge>
                          ))}
                        </div>
                      ) : (
                        <span className="text-muted-foreground">None specified</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant={examiner.isExaminerActive ? "default" : "secondary"}>
                        {examiner.isExaminerActive ? "Active" : "Inactive"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleEdit(examiner)}
                        data-testid={`button-edit-rate-${examiner.id}`}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Edit Rate Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Examiner Rate</DialogTitle>
            <DialogDescription>
              Update the daily rate and contact information for {editingExaminer?.firstName} {editingExaminer?.lastName}
            </DialogDescription>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="dailyRate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Daily Rate (£)</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="275.00" 
                        type="number" 
                        step="0.01" 
                        min="0"
                        data-testid="input-daily-rate"
                        {...field} 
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
                    <FormLabel>Phone Number</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="01234 567890" 
                        data-testid="input-phone"
                        {...field} 
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="specializations"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Specializations</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="Ballet, Modern, Tap (comma separated)" 
                        data-testid="input-specializations"
                        {...field} 
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="flex gap-2 justify-end">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsDialogOpen(false)}
                  data-testid="button-cancel-edit"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={updateRateMutation.isPending}
                  data-testid="button-save-rate"
                >
                  {updateRateMutation.isPending ? "Saving..." : "Save Changes"}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}