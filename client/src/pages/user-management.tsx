import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Users, Edit, Key, Building2, UserCheck, UserX, Shield, Plus, X, Search, Filter } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/authUtils";
import type { User, School } from "@shared/schema";

const updateUserSchema = z.object({
  role: z.enum(["school_admin", "system_admin", "examiner"]),
  schoolId: z.string().optional(),
  isActive: z.boolean(),
});

const addRoleSchema = z.object({
  role: z.enum(["school_admin", "system_admin", "examiner"]),
});

const changePasswordSchema = z.object({
  newPassword: z.string().min(8, "Password must be at least 8 characters"),
  confirmPassword: z.string(),
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

type UpdateUserForm = z.infer<typeof updateUserSchema>;
type ChangePasswordForm = z.infer<typeof changePasswordSchema>;
type AddRoleForm = z.infer<typeof addRoleSchema>;

interface ExtendedUser extends User {
  school?: School;
  roles?: string[];
}

export default function UserManagement() {
  const { toast } = useToast();
  const [editingUser, setEditingUser] = useState<ExtendedUser | null>(null);
  const [changingPasswordUser, setChangingPasswordUser] = useState<ExtendedUser | null>(null);
  const [managingRolesUser, setManagingRolesUser] = useState<ExtendedUser | null>(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isPasswordDialogOpen, setIsPasswordDialogOpen] = useState(false);
  const [isRolesDialogOpen, setIsRolesDialogOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("all");

  const { data: users = [], isLoading: usersLoading } = useQuery<ExtendedUser[]>({
    queryKey: ["/api/admin/users"],
    retry: false,
  });

  const { data: schools = [] } = useQuery<School[]>({
    queryKey: ["/api/schools"],
    retry: false,
  });

  const updateUserMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: UpdateUserForm }) => {
      const res = await apiRequest(`/api/admin/users/${id}`, "PUT", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
      toast({
        title: "Success",
        description: "User updated successfully",
      });
      setIsEditDialogOpen(false);
      setEditingUser(null);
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
        description: error.message || "Failed to update user",
        variant: "destructive",
      });
    },
  });

  const changePasswordMutation = useMutation({
    mutationFn: async ({ id, newPassword }: { id: string; newPassword: string }) => {
      const res = await apiRequest(`/api/admin/users/${id}/password`, "PUT", { newPassword });
      return res.json();
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Password changed successfully",
      });
      setIsPasswordDialogOpen(false);
      setChangingPasswordUser(null);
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
        description: error.message || "Failed to change password",
        variant: "destructive",
      });
    },
  });

  const addRoleMutation = useMutation({
    mutationFn: async ({ userId, role }: { userId: string; role: string }) => {
      const res = await apiRequest(`/api/users/${userId}/roles`, "POST", { role });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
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
        description: error.message || "Failed to add role",
        variant: "destructive",
      });
    },
  });

  const removeRoleMutation = useMutation({
    mutationFn: async ({ userId, role }: { userId: string; role: string }) => {
      const res = await apiRequest(`/api/users/${userId}/roles/${role}`, "DELETE");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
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
        description: error.message || "Failed to remove role",
        variant: "destructive",
      });
    },
  });

  const userForm = useForm<UpdateUserForm>({
    resolver: zodResolver(updateUserSchema),
    defaultValues: {
      role: "school_admin",
      schoolId: "none",
      isActive: true,
    },
  });

  const passwordForm = useForm<ChangePasswordForm>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      newPassword: "",
      confirmPassword: "",
    },
  });

  const roleForm = useForm<AddRoleForm>({
    resolver: zodResolver(addRoleSchema),
    defaultValues: {
      role: "examiner",
    },
  });

  const onEditUser = (user: ExtendedUser) => {
    setEditingUser(user);
    userForm.reset({
      role: user.role as "school_admin" | "system_admin" | "examiner",
      schoolId: user.school?.id || "none",
      isActive: user.isActive !== false,
    });
    setIsEditDialogOpen(true);
  };

  const onChangePassword = (user: ExtendedUser) => {
    setChangingPasswordUser(user);
    passwordForm.reset();
    setIsPasswordDialogOpen(true);
  };

  const onManageRoles = (user: ExtendedUser) => {
    setManagingRolesUser(user);
    roleForm.reset();
    setIsRolesDialogOpen(true);
  };

  const onSubmitUserUpdate = (data: UpdateUserForm) => {
    if (editingUser) {
      const submitData = {
        ...data,
        schoolId: data.schoolId === "none" ? undefined : data.schoolId,
      };
      updateUserMutation.mutate({ id: editingUser.id, data: submitData });
    }
  };

  const onSubmitPasswordChange = (data: ChangePasswordForm) => {
    if (changingPasswordUser) {
      changePasswordMutation.mutate({ 
        id: changingPasswordUser.id, 
        newPassword: data.newPassword 
      });
    }
  };

  const onAddRole = (data: AddRoleForm) => {
    if (managingRolesUser) {
      addRoleMutation.mutate({ 
        userId: managingRolesUser.id, 
        role: data.role 
      });
      roleForm.reset();
    }
  };

  const onRemoveRole = (userId: string, role: string) => {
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

  const getRoleBadgeColor = (role: string) => {
    switch (role) {
      case "system_admin": return "bg-red-50 text-red-700 border-red-200";
      case "examiner": return "bg-purple-50 text-purple-700 border-purple-200";
      case "school_admin": return "bg-blue-50 text-blue-700 border-blue-200";
      default: return "bg-gray-50 text-gray-700 border-gray-200";
    }
  };

  const getRoleIcon = (role: string) => {
    switch (role) {
      case "system_admin": return <Shield className="h-3 w-3" />;
      case "examiner": return <UserCheck className="h-3 w-3" />;
      case "school_admin": return <Building2 className="h-3 w-3" />;
      default: return <Users className="h-3 w-3" />;
    }
  };



  if (usersLoading) {
    return (
      <div className="container mx-auto py-8">
        <div className="flex items-center justify-center h-64">
          <div className="text-lg">Loading users...</div>
        </div>
      </div>
    );
  }

  // Filter users based on search term and role filter
  const filteredUsers = users.filter((user) => {
    const searchMatch = searchTerm === "" || 
      `${user.firstName || ""} ${user.lastName || ""}`.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.email.toLowerCase().includes(searchTerm.toLowerCase());

    const roleMatch = roleFilter === "all" || 
      user.role === roleFilter || 
      (user.roles && user.roles.includes(roleFilter));

    return searchMatch && roleMatch;
  });

  // Get unique roles for filter dropdown
  const allRoles = ["all", ...Array.from(new Set([
    ...users.map(user => user.role),
    ...users.flatMap(user => user.roles || [])
  ]))];

  return (
    <div className="container mx-auto py-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold" data-testid="text-page-title">User Management</h1>
          <p className="text-gray-600">Manage user accounts, roles, and permissions</p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="secondary" className="text-sm">
            {filteredUsers.length} of {users.length} user{users.length === 1 ? '' : 's'}
          </Badge>
        </div>
      </div>

      {/* Search and Filter Controls */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Filter className="h-5 w-5 mr-2" />
            Filter Users
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex gap-4 items-center">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search by name or email..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
                data-testid="input-search-users"
              />
            </div>
            <div className="w-48">
              <Select value={roleFilter} onValueChange={setRoleFilter}>
                <SelectTrigger data-testid="select-role-filter">
                  <SelectValue placeholder="Filter by role" />
                </SelectTrigger>
                <SelectContent>
                  {allRoles.map((role) => (
                    <SelectItem key={role} value={role}>
                      {role === "all" ? "All Roles" : role.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {(searchTerm || roleFilter !== "all") && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setSearchTerm("");
                  setRoleFilter("all");
                }}
                data-testid="button-clear-filters"
              >
                <X className="h-4 w-4 mr-1" />
                Clear
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Users className="h-5 w-5 mr-2" />
            System Users
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Roles</TableHead>
                <TableHead>School</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredUsers.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8">
                    <div className="flex flex-col items-center space-y-2">
                      <Users className="h-8 w-8 text-gray-400" />
                      <p className="text-gray-500">No users found matching your filters</p>
                      {(searchTerm || roleFilter !== "all") && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setSearchTerm("");
                            setRoleFilter("all");
                          }}
                          data-testid="button-clear-filters-table"
                        >
                          Clear filters
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                filteredUsers.map((user) => (
                <TableRow key={user.id} data-testid={`user-row-${user.id}`}>
                  <TableCell className="font-medium">
                    <div className="flex items-center">
                      {user.profileImageUrl ? (
                        <img 
                          src={user.profileImageUrl} 
                          alt="Profile" 
                          className="w-8 h-8 rounded-full object-cover mr-3"
                        />
                      ) : (
                        <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center mr-3">
                          <span className="text-gray-600 text-sm font-medium">
                            {user.firstName?.[0] || user.email?.[0] || "U"}
                          </span>
                        </div>
                      )}
                      <div>
                        <div className="font-medium">
                          {user.firstName && user.lastName 
                            ? `${user.firstName} ${user.lastName}`
                            : "No name provided"
                          }
                        </div>
                        <div className="text-sm text-gray-500">ID: {user.id}</div>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>{user.email}</TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {/* Primary role */}
                      <Badge className={`inline-flex items-center gap-1 ${getRoleBadgeColor(user.role)}`}>
                        {getRoleIcon(user.role)}
                        {user.role.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                        <span className="text-xs opacity-75">(Primary)</span>
                      </Badge>
                      {/* Additional roles */}
                      {user.roles?.filter(role => role !== user.role).map((role) => (
                        <Badge key={role} className={`inline-flex items-center gap-1 ${getRoleBadgeColor(role)}`}>
                          {getRoleIcon(role)}
                          {role.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                        </Badge>
                      ))}
                    </div>
                  </TableCell>
                  <TableCell>
                    {user.school ? (
                      <div className="flex items-center">
                        <Building2 className="h-4 w-4 mr-1 text-gray-400" />
                        <span className="text-sm">{user.school.name}</span>
                      </div>
                    ) : (
                      <span className="text-gray-400 text-sm">No school assigned</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge variant={user.isActive !== false ? "default" : "secondary"}>
                      {user.isActive !== false ? "Active" : "Disabled"}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => onEditUser(user)}
                        data-testid={`button-edit-user-${user.id}`}
                      >
                        <Edit className="h-4 w-4 mr-1" />
                        Edit
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => onChangePassword(user)}
                        data-testid={`button-change-password-${user.id}`}
                      >
                        <Key className="h-4 w-4 mr-1" />
                        Password
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => onManageRoles(user)}
                        data-testid={`button-manage-roles-${user.id}`}
                      >
                        <Users className="h-4 w-4 mr-1" />
                        Roles
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Edit User Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edit User</DialogTitle>
            <DialogDescription>
              Update user role, school assignment, and account status
            </DialogDescription>
          </DialogHeader>
          <Form {...userForm}>
            <form onSubmit={userForm.handleSubmit(onSubmitUserUpdate)} className="space-y-4">
              <FormField
                control={userForm.control}
                name="role"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Role</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-role">
                          <SelectValue placeholder="Select role" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="school_admin">School Admin</SelectItem>
                        <SelectItem value="dance_board">Dance Board</SelectItem>
                        <SelectItem value="system_admin">System Admin</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={userForm.control}
                name="schoolId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>School Assignment</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-school">
                          <SelectValue placeholder="Select school (optional)" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="none">No school assigned</SelectItem>
                        {schools.map((school) => (
                          <SelectItem key={school.id} value={school.id}>
                            {school.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={userForm.control}
                name="isActive"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                    <div className="space-y-0.5">
                      <FormLabel className="text-base">Account Status</FormLabel>
                      <div className="text-sm text-muted-foreground">
                        Enable or disable this user account
                      </div>
                    </div>
                    <FormControl>
                      <Switch
                        checked={field.value}
                        onCheckedChange={field.onChange}
                        data-testid="switch-active"
                      />
                    </FormControl>
                  </FormItem>
                )}
              />

              <div className="flex justify-end space-x-2 pt-4">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setIsEditDialogOpen(false)}
                >
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  disabled={updateUserMutation.isPending}
                  data-testid="button-save-user"
                >
                  {updateUserMutation.isPending ? "Saving..." : "Save Changes"}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Change Password Dialog */}
      <Dialog open={isPasswordDialogOpen} onOpenChange={setIsPasswordDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Change Password</DialogTitle>
            <DialogDescription>
              Set a new password for {changingPasswordUser?.firstName} {changingPasswordUser?.lastName || changingPasswordUser?.email}
            </DialogDescription>
          </DialogHeader>
          <Form {...passwordForm}>
            <form onSubmit={passwordForm.handleSubmit(onSubmitPasswordChange)} className="space-y-4">
              <FormField
                control={passwordForm.control}
                name="newPassword"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>New Password</FormLabel>
                    <FormControl>
                      <Input 
                        type="password" 
                        {...field} 
                        data-testid="input-new-password"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={passwordForm.control}
                name="confirmPassword"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Confirm Password</FormLabel>
                    <FormControl>
                      <Input 
                        type="password" 
                        {...field} 
                        data-testid="input-confirm-password"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="flex justify-end space-x-2 pt-4">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setIsPasswordDialogOpen(false)}
                >
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  disabled={changePasswordMutation.isPending}
                  data-testid="button-change-password"
                >
                  {changePasswordMutation.isPending ? "Changing..." : "Change Password"}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Role Management Dialog */}
      <Dialog open={isRolesDialogOpen} onOpenChange={setIsRolesDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Manage User Roles</DialogTitle>
            <DialogDescription>
              Manage roles for {managingRolesUser?.firstName} {managingRolesUser?.lastName || managingRolesUser?.email}
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-6">
            {/* Current Roles */}
            <div>
              <h4 className="text-sm font-medium mb-3">Current Roles</h4>
              <div className="space-y-2">
                {/* Primary Role */}
                <div className="flex items-center justify-between p-3 border rounded-lg bg-blue-50">
                  <div className="flex items-center gap-2">
                    <Badge className={`inline-flex items-center gap-1 ${getRoleBadgeColor(managingRolesUser?.role || "")}`}>
                      {getRoleIcon(managingRolesUser?.role || "")}
                      {managingRolesUser?.role?.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                    </Badge>
                    <span className="text-sm text-blue-700 font-medium">Primary Role</span>
                  </div>
                  <span className="text-xs text-blue-600">Cannot be removed</span>
                </div>
                
                {/* Additional Roles */}
                {managingRolesUser?.roles?.filter(role => role !== managingRolesUser.role).map((role) => (
                  <div key={role} className="flex items-center justify-between p-3 border rounded-lg">
                    <Badge className={`inline-flex items-center gap-1 ${getRoleBadgeColor(role)}`}>
                      {getRoleIcon(role)}
                      {role.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                    </Badge>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => onRemoveRole(managingRolesUser.id, role)}
                      disabled={removeRoleMutation.isPending}
                      className="text-red-600 hover:text-red-800 hover:bg-red-50"
                      data-testid={`button-remove-role-${role}`}
                    >
                      <X className="h-3 w-3" />
                      Remove
                    </Button>
                  </div>
                ))}
                
                {(!managingRolesUser?.roles || managingRolesUser.roles.filter(role => role !== managingRolesUser.role).length === 0) && (
                  <div className="text-sm text-gray-500 italic p-3 border border-dashed rounded-lg">
                    No additional roles assigned
                  </div>
                )}
              </div>
            </div>

            {/* Add New Role */}
            <div>
              <h4 className="text-sm font-medium mb-3">Add New Role</h4>
              <Form {...roleForm}>
                <form onSubmit={roleForm.handleSubmit(onAddRole)} className="flex gap-2">
                  <FormField
                    control={roleForm.control}
                    name="role"
                    render={({ field }) => (
                      <FormItem className="flex-1">
                        <FormControl>
                          <Select onValueChange={field.onChange} value={field.value}>
                            <SelectTrigger data-testid="select-add-role">
                              <SelectValue placeholder="Select role to add" />
                            </SelectTrigger>
                            <SelectContent>
                              {["school_admin", "system_admin", "examiner"]
                                .filter(role => !managingRolesUser?.roles?.includes(role))
                                .map((role) => (
                                  <SelectItem key={role} value={role}>
                                    <div className="flex items-center gap-2">
                                      {getRoleIcon(role)}
                                      {role.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                                    </div>
                                  </SelectItem>
                                ))}
                            </SelectContent>
                          </Select>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <Button
                    type="submit"
                    disabled={addRoleMutation.isPending}
                    data-testid="button-add-role"
                  >
                    <Plus className="h-3 w-3 mr-1" />
                    Add
                  </Button>
                </form>
              </Form>
            </div>
          </div>

          <div className="flex justify-end pt-4">
            <Button 
              type="button" 
              variant="outline" 
              onClick={() => setIsRolesDialogOpen(false)}
            >
              Close
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}