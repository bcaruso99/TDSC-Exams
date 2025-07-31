import React, { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { CheckCircle2, XCircle, Clock, AlertTriangle, FileCheck, User } from 'lucide-react';
import { format } from 'date-fns';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';
import { isUnauthorizedError } from '@/lib/authUtils';

interface ResultAwaitingVerification {
  resultId: string;
  slotAssignmentId: string;
  totalMarks: number | null;
  finalGrade: string | null;
  isAbsent: boolean;
  status: string;
  submittedAt: string;
  submittedBy: string;
  studentName: string;
  qualificationLevel: string;
  qualificationGenre: string;
  timetableName: string;
  schoolName: string;
  examDate: string;
}

export default function ResultVerification() {
  const { toast } = useToast();
  const [selectedResults, setSelectedResults] = useState<Set<string>>(new Set());

  // Fetch results awaiting verification
  const { data: results = [], isLoading } = useQuery({
    queryKey: ['/api/admin/results-awaiting-verification'],
    retry: false,
  });

  // Verification mutation
  const verificationMutation = useMutation({
    mutationFn: async ({ action, slotAssignmentIds }: { action: 'verify' | 'reject'; slotAssignmentIds: string[] }) => {
      return apiRequest('/api/admin/verify-results', 'POST', {
        slotAssignmentIds,
        action,
      });
    },
    onSuccess: (_, { action }) => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/results-awaiting-verification'] });
      setSelectedResults(new Set());
      toast({
        title: 'Success',
        description: action === 'verify' 
          ? 'Results verified and published successfully'
          : 'Results rejected and returned to examiner',
      });
    },
    onError: (error: any) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: 'Unauthorized',
          description: 'You are logged out. Logging in again...',
          variant: 'destructive',
        });
        setTimeout(() => {
          window.location.href = '/api/login';
        }, 500);
        return;
      }
      toast({
        title: 'Error',
        description: 'Failed to process verification',
        variant: 'destructive',
      });
    },
  });

  const handleSelectResult = (slotAssignmentId: string) => {
    const newSelected = new Set(selectedResults);
    if (newSelected.has(slotAssignmentId)) {
      newSelected.delete(slotAssignmentId);
    } else {
      newSelected.add(slotAssignmentId);
    }
    setSelectedResults(newSelected);
  };

  const handleSelectAll = () => {
    if (selectedResults.size === results.length) {
      setSelectedResults(new Set());
    } else {
      setSelectedResults(new Set(results.map((r: ResultAwaitingVerification) => r.slotAssignmentId)));
    }
  };

  const handleVerify = () => {
    if (selectedResults.size === 0) return;
    verificationMutation.mutate({
      action: 'verify',
      slotAssignmentIds: Array.from(selectedResults),
    });
  };

  const handleReject = () => {
    if (selectedResults.size === 0) return;
    verificationMutation.mutate({
      action: 'reject',
      slotAssignmentIds: Array.from(selectedResults),
    });
  };

  if (isLoading) {
    return (
      <div className="container mx-auto p-6 space-y-6" data-testid="page-result-verification">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold" data-testid="text-page-title">Result Verification</h1>
            <p className="text-muted-foreground">Review and approve examiner submissions</p>
          </div>
        </div>
        <Card>
          <CardContent className="text-center py-12">
            <Clock className="h-12 w-12 text-muted-foreground mx-auto mb-4 animate-spin" />
            <p className="text-muted-foreground">Loading results...</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6" data-testid="page-result-verification">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold" data-testid="text-page-title">Result Verification</h1>
          <p className="text-muted-foreground">
            Review and approve examiner submissions ({results.length} awaiting verification)
          </p>
        </div>
        
        {results.length > 0 && (
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="px-3 py-1">
              <Clock className="h-4 w-4 mr-1" />
              {selectedResults.size} selected
            </Badge>
            {selectedResults.size > 0 && (
              <>
                <Button
                  onClick={handleVerify}
                  disabled={verificationMutation.isPending}
                  className="bg-green-600 hover:bg-green-700"
                  data-testid="button-verify-results"
                >
                  <CheckCircle2 className="h-4 w-4 mr-2" />
                  Verify & Publish
                </Button>
                <Button
                  onClick={handleReject}
                  disabled={verificationMutation.isPending}
                  variant="destructive"
                  data-testid="button-reject-results"
                >
                  <XCircle className="h-4 w-4 mr-2" />
                  Reject
                </Button>
              </>
            )}
          </div>
        )}
      </div>

      {results.length === 0 ? (
        <Card>
          <CardContent className="text-center py-12">
            <FileCheck className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">No Results Awaiting Verification</h3>
            <p className="text-muted-foreground">
              All examiner submissions have been processed.
            </p>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5" />
              Results Awaiting Verification
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12">
                    <Checkbox
                      checked={selectedResults.size === results.length && results.length > 0}
                      onCheckedChange={handleSelectAll}
                      data-testid="checkbox-select-all"
                    />
                  </TableHead>
                  <TableHead>Student</TableHead>
                  <TableHead>Qualification</TableHead>
                  <TableHead>School</TableHead>
                  <TableHead>Timetable</TableHead>
                  <TableHead>Exam Date</TableHead>
                  <TableHead>Score</TableHead>
                  <TableHead>Grade</TableHead>
                  <TableHead>Submitted By</TableHead>
                  <TableHead>Submitted At</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {results.map((result: ResultAwaitingVerification) => (
                  <TableRow
                    key={result.slotAssignmentId}
                    className={`cursor-pointer ${
                      selectedResults.has(result.slotAssignmentId) ? 'bg-muted/50' : ''
                    }`}
                    onClick={() => handleSelectResult(result.slotAssignmentId)}
                    data-testid={`row-result-${result.slotAssignmentId}`}
                  >
                    <TableCell>
                      <Checkbox
                        checked={selectedResults.has(result.slotAssignmentId)}
                        onCheckedChange={() => handleSelectResult(result.slotAssignmentId)}
                        data-testid={`checkbox-result-${result.slotAssignmentId}`}
                      />
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <User className="h-4 w-4 text-muted-foreground" />
                        <span className="font-medium" data-testid={`text-student-${result.slotAssignmentId}`}>
                          {result.studentName}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell data-testid={`text-qualification-${result.slotAssignmentId}`}>
                      {result.qualificationLevel} {result.qualificationGenre}
                    </TableCell>
                    <TableCell data-testid={`text-school-${result.slotAssignmentId}`}>
                      {result.schoolName}
                    </TableCell>
                    <TableCell data-testid={`text-timetable-${result.slotAssignmentId}`}>
                      {result.timetableName}
                    </TableCell>
                    <TableCell data-testid={`text-exam-date-${result.slotAssignmentId}`}>
                      {format(new Date(result.examDate), 'dd/MM/yyyy')}
                    </TableCell>
                    <TableCell data-testid={`text-score-${result.slotAssignmentId}`}>
                      {result.isAbsent ? (
                        <Badge variant="secondary" className="bg-red-100 text-red-800">
                          Absent
                        </Badge>
                      ) : (
                        <span className="font-medium">{result.totalMarks}</span>
                      )}
                    </TableCell>
                    <TableCell data-testid={`text-grade-${result.slotAssignmentId}`}>
                      {result.finalGrade ? (
                        <Badge variant="secondary" className="bg-green-100 text-green-800">
                          {result.finalGrade}
                        </Badge>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell data-testid={`text-submitted-by-${result.slotAssignmentId}`}>
                      {result.submittedBy}
                    </TableCell>
                    <TableCell data-testid={`text-submitted-at-${result.slotAssignmentId}`}>
                      {format(new Date(result.submittedAt), 'dd/MM/yyyy HH:mm')}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}