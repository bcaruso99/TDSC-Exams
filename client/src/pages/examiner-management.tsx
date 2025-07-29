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
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { UserCheck, Plus, Minus, Users, Shield, School } from "lucide-react";
import { isUnauthorizedError } from "@/lib/authUtils";
import type { User } from "@shared/schema";

type UserWithRoles = User & { 
  roles: string[];
  school?: { id: string; name: string } | null;
};

const AVAILABLE_ROLES = [
  { value: "school_admin", label: "School Admin", icon: School },
  { value: "examiner", label: "Examiner", icon: UserCheck },
  { value: "dance_board", label: "Dance Board", icon: Shield },
];

const getRoleBadgeColor = (role: string) => {
  switch (role) {
    case "school_admin": return "bg-blue-50 text-blue-700 border-blue-200";
    case "examiner": return "bg-green-50 text-green-700 border-green-200";
    case "dance_board": return "bg-purple-50 text-purple-700 border-purple-200";
    case "system_admin": return "bg-red-50 text-red-700 border-red-200";
    default: return "bg-gray-50 text-gray-700 border-gray-200";
  }
};

export default function ExaminerManagement() {
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [selectedRole, setSelectedRole] = useState<string>("");
  const [isAddRoleDialogOpen, setIsAddRoleDialogOpen] = useState(false);
  const { toast } = useToast();

  // Fetch all users with their roles
  const { data: users = [], isLoading } = useQuery<UserWithRoles[]>({
    queryKey: ["/api/admin/users"],
    retry: false,
  });

  // Fetch available examiners
  const { data: examiners = [] } = useQuery<User[]>({
    queryKey: ["/api/users/examiners"],
    retry: false,
  });

  const addRoleMutation = useMutation({
    mutationFn: async ({ userId, role }: { userId: string; role: string }) => {
      const res = await apiRequest("POST", `/api/users/${userId}/roles`, { role });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
      queryClient.invalidateQueries({ queryKey: ["/api/users/examiners"] });
      setIsAddRoleDialogOpen(false);
      setSelectedUserId(null);
      setSelectedRole("");
      toast({
        title: "Success",
        description: "Role added successfully",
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
        description: "Failed to add role",
        variant: "destructive",
      });
    },
  });

  const removeRoleMutation = useMutation({
    mutationFn: async ({ userId, role }: { userId: string; role: string }) => {
      const res = await apiRequest("DELETE", `/api/users/${userId}/roles/${role}`);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
      queryClient.invalidateQueries({ queryKey: ["/api/users/examiners"] });
      toast({
        title: "Success",
        description: "Role removed successfully",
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
        description: "Failed to remove role",
        variant: "destructive",
      });
    },
  });

  const handleAddRole = () => {
    if (selectedUserId && selectedRole) {
      addRoleMutation.mutate({ userId: selectedUserId, role: selectedRole });
    }
  };

  const handleRemoveRole = (userId: string, role: string) => {
    // Prevent removing the primary role
    const user = users.find(u => u.id === userId);
    if (user && user.role === role) {
      toast({
        title: "Cannot Remove Primary Role",
        description: "You cannot remove a user's primary role. This role is set during registration.",
        variant: "destructive",
      });
      return;
    }
    
    removeRoleMutation.mutate({ userId, role });
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-6xl">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2" data-testid="text-examiner-management-title">
          User Role Management
        </h1>
        <p className="text-gray-600">
          Manage user roles and permissions across the platform
        </p>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Users className="h-5 w-5 text-gray-600" />
              <div>
                <p className="text-sm text-gray-600">Total Users</p>
                <p className="text-xl font-semibold">{users.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <UserCheck className="h-5 w-5 text-green-600" />
              <div>
                <p className="text-sm text-gray-600">Examiners</p>
                <p className="text-xl font-semibold">{examiners.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <School className="h-5 w-5 text-blue-600" />
              <div>
                <p className="text-sm text-gray-600">School Admins</p>
                <p className="text-xl font-semibold">
                  {users.filter(u => u.role === "school_admin" || u.roles?.includes("school_admin")).length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Shield className="h-5 w-5 text-purple-600" />
              <div>
                <p className="text-sm text-gray-600">Dance Board</p>
                <p className="text-xl font-semibold">
                  {users.filter(u => u.role === "dance_board" || u.roles?.includes("dance_board")).length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Users Table */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              User Role Management
            </CardTitle>
            <Dialog open={isAddRoleDialogOpen} onOpenChange={setIsAddRoleDialogOpen}>
              <DialogTrigger asChild>
                <Button data-testid="button-add-role">
                  <Plus className="h-4 w-4 mr-2" />
                  Add Role
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Add Role to User</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Select User
                    </label>
                    <Select value={selectedUserId || ""} onValueChange={setSelectedUserId}>
                      <SelectTrigger data-testid="select-user">
                        <SelectValue placeholder="Choose a user..." />
                      </SelectTrigger>
                      <SelectContent>
                        {users.map((user) => (
                          <SelectItem key={user.id} value={user.id}>
                            {user.firstName} {user.lastName} ({user.email})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Select Role
                    </label>
                    <Select value={selectedRole} onValueChange={setSelectedRole}>
                      <SelectTrigger data-testid="select-role">
                        <SelectValue placeholder="Choose a role..." />
                      </SelectTrigger>
                      <SelectContent>
                        {AVAILABLE_ROLES.map((role) => (
                          <SelectItem key={role.value} value={role.value}>
                            {role.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex space-x-2">
                    <Button 
                      onClick={handleAddRole}
                      disabled={!selectedUserId || !selectedRole || addRoleMutation.isPending}
                      data-testid="button-confirm-add-role"
                    >
                      {addRoleMutation.isPending ? "Adding..." : "Add Role"}
                    </Button>
                    <Button 
                      variant="outline" 
                      onClick={() => setIsAddRoleDialogOpen(false)}
                      data-testid="button-cancel-add-role"
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>User</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Primary Role</TableHead>
                <TableHead>Additional Roles</TableHead>
                <TableHead>School</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((user) => (
                <TableRow key={user.id} data-testid={`row-user-${user.id}`}>
                  <TableCell>
                    <div className="flex items-center space-x-2">
                      {user.profileImageUrl && (
                        <img 
                          src={user.profileImageUrl} 
                          alt={`${user.firstName} ${user.lastName}`}
                          className="w-8 h-8 rounded-full object-cover"
                        />
                      )}
                      <span className="font-medium">
                        {user.firstName} {user.lastName}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell data-testid={`text-email-${user.id}`}>
                    {user.email}
                  </TableCell>
                  <TableCell>
                    <Badge className={getRoleBadgeColor(user.role)} data-testid={`badge-primary-role-${user.id}`}>
                      {user.role === "school_admin" ? "School Admin" :
                       user.role === "dance_board" ? "Dance Board" :
                       user.role === "system_admin" ? "System Admin" :
                       user.role}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {user.roles?.filter(role => role !== user.role).map((role) => (
                        <div key={role} className="flex items-center space-x-1">
                          <Badge 
                            className={getRoleBadgeColor(role)} 
                            data-testid={`badge-additional-role-${user.id}-${role}`}
                          >
                            {role === "school_admin" ? "School Admin" :
                             role === "examiner" ? "Examiner" :
                             role === "dance_board" ? "Dance Board" :
                             role}
                          </Badge>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-4 w-4 p-0 hover:bg-red-100"
                            onClick={() => handleRemoveRole(user.id, role)}
                            disabled={removeRoleMutation.isPending}
                            data-testid={`button-remove-role-${user.id}-${role}`}
                          >
                            <Minus className="h-3 w-3 text-red-600" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  </TableCell>
                  <TableCell data-testid={`text-school-${user.id}`}>
                    {user.school?.name || "-"}
                  </TableCell>
                  <TableCell>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setSelectedUserId(user.id);
                        setIsAddRoleDialogOpen(true);
                      }}
                      data-testid={`button-manage-roles-${user.id}`}
                    >
                      <Plus className="h-4 w-4 mr-1" />
                      Add Role
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}