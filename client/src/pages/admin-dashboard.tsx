import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CheckCircle, XCircle, Building2, Calendar, Users, AlertCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/authUtils";

interface School {
  id: string;
  name: string;
  address: string;
  contactEmail: string;
  contactPhone: string;
  createdAt: string;
}

interface Timetable {
  id: string;
  title: string;
  examDate: string;
  status: string;
  submittedAt?: string;
  approvedAt?: string;
  rejectedAt?: string;
  rejectionReason?: string;
  school: School;
  venue: {
    id: string;
    name: string;
    capacity: number;
  };
}

export default function AdminDashboard() {
  const { toast } = useToast();
  const [selectedTab, setSelectedTab] = useState("timetables");

  const { data: timetables = [], isLoading: isLoadingTimetables } = useQuery<Timetable[]>({
    queryKey: ["/api/timetables"],
    retry: false,
  });

  const { data: schools = [], isLoading: isLoadingSchools } = useQuery<School[]>({
    queryKey: ["/api/schools"],
    retry: false,
  });

  const approveMutation = useMutation({
    mutationFn: async (timetableId: string) => {
      const res = await apiRequest("POST", `/api/timetables/${timetableId}/approve`, {});
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/timetables"] });
      toast({
        title: "Success",
        description: "Timetable approved successfully",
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
        description: "Failed to approve timetable",
        variant: "destructive",
      });
    },
  });

  const rejectMutation = useMutation({
    mutationFn: async ({ timetableId, reason }: { timetableId: string; reason: string }) => {
      const res = await apiRequest("POST", `/api/timetables/${timetableId}/reject`, {
        rejectionReason: reason,
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/timetables"] });
      toast({
        title: "Success",
        description: "Timetable rejected",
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
        description: "Failed to reject timetable",
        variant: "destructive",
      });
    },
  });

  const handleReject = (timetableId: string) => {
    const reason = prompt("Please provide a reason for rejection:");
    if (reason) {
      rejectMutation.mutate({ timetableId, reason });
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "draft":
        return <Badge variant="secondary">Draft</Badge>;
      case "pending_approval":
        return <Badge variant="outline" className="border-yellow-500 text-yellow-700">Pending</Badge>;
      case "approved":
        return <Badge variant="default" className="bg-green-600">Approved</Badge>;
      case "rejected":
        return <Badge variant="destructive">Rejected</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  const pendingTimetables = (timetables as Timetable[]).filter((t: Timetable) => t.status === "pending_approval");
  const approvedTimetables = (timetables as Timetable[]).filter((t: Timetable) => t.status === "approved");
  const rejectedTimetables = (timetables as Timetable[]).filter((t: Timetable) => t.status === "rejected");

  return (
    <div className="p-6 space-y-6" data-testid="admin-dashboard">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">TDSC System Admin Dashboard</h1>
          <p className="text-gray-600 mt-1">Manage all dance schools and TDSC timetable approvals</p>
        </div>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Schools</CardTitle>
            <Building2 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{(schools as School[]).length}</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending Approvals</CardTitle>
            <AlertCircle className="h-4 w-4 text-yellow-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-600">{pendingTimetables.length}</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Approved Timetables</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{approvedTimetables.length}</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Timetables</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{(timetables as Timetable[]).length}</div>
          </CardContent>
        </Card>
      </div>

      <Tabs value={selectedTab} onValueChange={setSelectedTab}>
        <TabsList>
          <TabsTrigger value="timetables">Timetables</TabsTrigger>
          <TabsTrigger value="schools">Schools</TabsTrigger>
        </TabsList>

        <TabsContent value="timetables" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Timetable Management</CardTitle>
            </CardHeader>
            <CardContent>
              {isLoadingTimetables ? (
                <div className="text-center py-8">Loading timetables...</div>
              ) : (timetables as Timetable[]).length === 0 ? (
                <div className="text-center py-8 text-gray-500">No timetables found</div>
              ) : (
                <div className="space-y-4">
                  {(timetables as Timetable[]).map((timetable: Timetable) => (
                    <div
                      key={timetable.id}
                      className="border rounded-lg p-4 hover:shadow-md transition-shadow"
                      data-testid={`timetable-${timetable.id}`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                            <h3 className="font-semibold text-lg">{timetable.title}</h3>
                            {getStatusBadge(timetable.status)}
                          </div>
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm text-gray-600">
                            <div>
                              <span className="font-medium">School:</span> {timetable.school.name}
                            </div>
                            <div>
                              <span className="font-medium">Venue:</span> {timetable.venue.name}
                            </div>
                            <div>
                              <span className="font-medium">Exam Date:</span>{" "}
                              {new Date(timetable.examDate).toLocaleDateString()}
                            </div>
                            <div>
                              <span className="font-medium">Submitted:</span>{" "}
                              {timetable.submittedAt 
                                ? new Date(timetable.submittedAt).toLocaleDateString()
                                : "Not submitted"
                              }
                            </div>
                          </div>
                          {timetable.rejectionReason && (
                            <div className="mt-2 p-2 bg-red-50 border border-red-200 rounded text-sm">
                              <span className="font-medium text-red-800">Rejection Reason:</span>{" "}
                              <span className="text-red-700">{timetable.rejectionReason}</span>
                            </div>
                          )}
                        </div>
                        {timetable.status === "pending_approval" && (
                          <div className="flex gap-2 ml-4">
                            <Button
                              size="sm"
                              onClick={() => approveMutation.mutate(timetable.id)}
                              disabled={approveMutation.isPending}
                              data-testid={`button-approve-${timetable.id}`}
                            >
                              <CheckCircle className="h-4 w-4 mr-1" />
                              Approve
                            </Button>
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() => handleReject(timetable.id)}
                              disabled={rejectMutation.isPending}
                              data-testid={`button-reject-${timetable.id}`}
                            >
                              <XCircle className="h-4 w-4 mr-1" />
                              Reject
                            </Button>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="schools" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Schools Management</CardTitle>
            </CardHeader>
            <CardContent>
              {isLoadingSchools ? (
                <div className="text-center py-8">Loading schools...</div>
              ) : (schools as School[]).length === 0 ? (
                <div className="text-center py-8 text-gray-500">No schools found</div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {(schools as School[]).map((school: School) => (
                    <Card key={school.id} data-testid={`school-${school.id}`}>
                      <CardHeader>
                        <CardTitle className="text-lg">{school.name}</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-2 text-sm">
                          <div>
                            <span className="font-medium">Address:</span> {school.address}
                          </div>
                          <div>
                            <span className="font-medium">Email:</span> {school.contactEmail}
                          </div>
                          <div>
                            <span className="font-medium">Phone:</span> {school.contactPhone}
                          </div>
                          <div>
                            <span className="font-medium">Created:</span>{" "}
                            {new Date(school.createdAt).toLocaleDateString()}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}