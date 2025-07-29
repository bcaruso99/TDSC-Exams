import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Plus, Edit, Trash2, Save, X, Landmark } from "lucide-react";
import { useState } from "react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Switch } from "@/components/ui/switch";

interface BankDetails {
  id: string;
  bankName: string;
  accountName: string;
  accountNumber: string;
  sortCode: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export default function BankDetailsManagement() {
  const { toast } = useToast();
  const [editingItem, setEditingItem] = useState<BankDetails | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newItem, setNewItem] = useState({
    bankName: "",
    accountName: "",
    accountNumber: "",
    sortCode: "",
    isActive: true
  });

  const { data: bankDetails = [], isLoading } = useQuery<BankDetails[]>({
    queryKey: ["/api/admin/bank-details"],
    retry: false,
  });

  const createMutation = useMutation({
    mutationFn: (data: any) => apiRequest("/api/admin/bank-details", "POST", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/bank-details"] });
      toast({ title: "Bank details created successfully" });
      setShowAddForm(false);
      setNewItem({ bankName: "", accountName: "", accountNumber: "", sortCode: "", isActive: true });
    },
    onError: () => {
      toast({ title: "Failed to create bank details", variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => 
      apiRequest(`/api/admin/bank-details/${id}`, "PUT", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/bank-details"] });
      toast({ title: "Bank details updated successfully" });
      setEditingItem(null);
    },
    onError: () => {
      toast({ title: "Failed to update bank details", variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiRequest(`/api/admin/bank-details/${id}`, "DELETE"),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/bank-details"] });
      toast({ title: "Bank details deleted successfully" });
    },
    onError: () => {
      toast({ title: "Failed to delete bank details", variant: "destructive" });
    },
  });

  const handleAdd = () => {
    if (!newItem.bankName || !newItem.accountName || !newItem.accountNumber || !newItem.sortCode) {
      toast({ title: "Please fill in all required fields", variant: "destructive" });
      return;
    }
    createMutation.mutate(newItem);
  };

  const handleSaveEdit = () => {
    if (!editingItem) return;
    
    if (!editingItem.bankName || !editingItem.accountName || !editingItem.accountNumber || !editingItem.sortCode) {
      toast({ title: "Please fill in all required fields", variant: "destructive" });
      return;
    }
    
    updateMutation.mutate({
      id: editingItem.id,
      data: {
        bankName: editingItem.bankName,
        accountName: editingItem.accountName,
        accountNumber: editingItem.accountNumber,
        sortCode: editingItem.sortCode,
        isActive: editingItem.isActive,
      }
    });
  };

  const handleDelete = (id: string) => {
    if (confirm("Are you sure you want to delete this bank detail?")) {
      deleteMutation.mutate(id);
    }
  };

  const formatSortCode = (value: string) => {
    const cleaned = value.replace(/\D/g, '');
    const match = cleaned.match(/^(\d{0,2})(\d{0,2})(\d{0,2})$/);
    if (match) {
      return [match[1], match[2], match[3]].filter(x => x).join('-');
    }
    return value;
  };

  if (isLoading) {
    return <div>Loading bank details...</div>;
  }

  return (
    <div className="space-y-6" data-testid="page-bank-details">
      <div>
        <h1 className="text-3xl font-bold tracking-tight" data-testid="title-bank-details">
          Bank Details Management
        </h1>
        <p className="text-muted-foreground" data-testid="subtitle-bank-details">
          Manage bank account details used for payment instructions
        </p>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Landmark className="h-5 w-5" />
                Bank Account Details
              </CardTitle>
              <CardDescription>
                Configure bank account information displayed to users during payment
              </CardDescription>
            </div>
            <Button onClick={() => setShowAddForm(true)} disabled={showAddForm} data-testid="button-add-bank-details">
              <Plus className="h-4 w-4 mr-2" />
              Add Bank Details
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {showAddForm && (
            <div className="mb-6 p-4 border rounded-lg bg-gray-50" data-testid="form-add-bank-details">
              <h3 className="font-medium mb-4">Add New Bank Details</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="new-bank-name">Bank Name</Label>
                  <Input
                    id="new-bank-name"
                    value={newItem.bankName}
                    onChange={(e) => setNewItem({ ...newItem, bankName: e.target.value })}
                    placeholder="e.g., Barclays Bank"
                    data-testid="input-new-bank-name"
                  />
                </div>
                <div>
                  <Label htmlFor="new-account-name">Account Name</Label>
                  <Input
                    id="new-account-name"
                    value={newItem.accountName}
                    onChange={(e) => setNewItem({ ...newItem, accountName: e.target.value })}
                    placeholder="e.g., The Dance School Company Ltd"
                    data-testid="input-new-account-name"
                  />
                </div>
                <div>
                  <Label htmlFor="new-sort-code">Sort Code</Label>
                  <Input
                    id="new-sort-code"
                    value={newItem.sortCode}
                    onChange={(e) => setNewItem({ ...newItem, sortCode: formatSortCode(e.target.value) })}
                    placeholder="12-34-56"
                    maxLength={8}
                    data-testid="input-new-sort-code"
                  />
                </div>
                <div>
                  <Label htmlFor="new-account-number">Account Number</Label>
                  <Input
                    id="new-account-number"
                    value={newItem.accountNumber}
                    onChange={(e) => setNewItem({ ...newItem, accountNumber: e.target.value.replace(/\D/g, '').slice(0, 8) })}
                    placeholder="12345678"
                    maxLength={8}
                    data-testid="input-new-account-number"
                  />
                </div>
              </div>
              <div className="flex items-center space-x-2 mt-4">
                <Switch
                  id="new-is-active"
                  checked={newItem.isActive}
                  onCheckedChange={(checked) => setNewItem({ ...newItem, isActive: checked })}
                  data-testid="switch-new-is-active"
                />
                <Label htmlFor="new-is-active">Active</Label>
              </div>
              <div className="flex gap-2 mt-4">
                <Button 
                  onClick={handleAdd} 
                  disabled={createMutation.isPending}
                  data-testid="button-save-new-bank-details"
                >
                  <Save className="h-4 w-4 mr-2" />
                  Save
                </Button>
                <Button 
                  variant="outline" 
                  onClick={() => {
                    setShowAddForm(false);
                    setNewItem({ bankName: "", accountName: "", accountNumber: "", sortCode: "", isActive: true });
                  }}
                  data-testid="button-cancel-new-bank-details"
                >
                  <X className="h-4 w-4 mr-2" />
                  Cancel
                </Button>
              </div>
            </div>
          )}

          {bankDetails.length === 0 ? (
            <Alert>
              <AlertDescription>
                No bank details configured. Add bank details to display payment instructions to users.
              </AlertDescription>
            </Alert>
          ) : (
            <div className="space-y-4">
              {bankDetails.map((item) => (
                <div key={item.id} className="border rounded-lg p-4" data-testid={`bank-details-${item.id}`}>
                  {editingItem?.id === item.id ? (
                    <div className="space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <Label htmlFor="edit-bank-name">Bank Name</Label>
                          <Input
                            id="edit-bank-name"
                            value={editingItem.bankName}
                            onChange={(e) => setEditingItem({ ...editingItem, bankName: e.target.value })}
                            data-testid="input-edit-bank-name"
                          />
                        </div>
                        <div>
                          <Label htmlFor="edit-account-name">Account Name</Label>
                          <Input
                            id="edit-account-name"
                            value={editingItem.accountName}
                            onChange={(e) => setEditingItem({ ...editingItem, accountName: e.target.value })}
                            data-testid="input-edit-account-name"
                          />
                        </div>
                        <div>
                          <Label htmlFor="edit-sort-code">Sort Code</Label>
                          <Input
                            id="edit-sort-code"
                            value={editingItem.sortCode}
                            onChange={(e) => setEditingItem({ ...editingItem, sortCode: formatSortCode(e.target.value) })}
                            maxLength={8}
                            data-testid="input-edit-sort-code"
                          />
                        </div>
                        <div>
                          <Label htmlFor="edit-account-number">Account Number</Label>
                          <Input
                            id="edit-account-number"
                            value={editingItem.accountNumber}
                            onChange={(e) => setEditingItem({ ...editingItem, accountNumber: e.target.value.replace(/\D/g, '').slice(0, 8) })}
                            maxLength={8}
                            data-testid="input-edit-account-number"
                          />
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Switch
                          id="edit-is-active"
                          checked={editingItem.isActive}
                          onCheckedChange={(checked) => setEditingItem({ ...editingItem, isActive: checked })}
                          data-testid="switch-edit-is-active"
                        />
                        <Label htmlFor="edit-is-active">Active</Label>
                      </div>
                      <div className="flex gap-2">
                        <Button 
                          onClick={handleSaveEdit} 
                          disabled={updateMutation.isPending}
                          data-testid="button-save-edit-bank-details"
                        >
                          <Save className="h-4 w-4 mr-2" />
                          Save
                        </Button>
                        <Button 
                          variant="outline" 
                          onClick={() => setEditingItem(null)}
                          data-testid="button-cancel-edit-bank-details"
                        >
                          <X className="h-4 w-4 mr-2" />
                          Cancel
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between">
                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          <h3 className="font-medium" data-testid={`text-bank-name-${item.id}`}>
                            {item.bankName}
                          </h3>
                          <Badge variant={item.isActive ? "default" : "secondary"} data-testid={`badge-status-${item.id}`}>
                            {item.isActive ? "Active" : "Inactive"}
                          </Badge>
                        </div>
                        <div className="text-sm text-gray-600 space-y-1">
                          <div data-testid={`text-account-name-${item.id}`}>
                            <strong>Account Name:</strong> {item.accountName}
                          </div>
                          <div data-testid={`text-sort-code-${item.id}`}>
                            <strong>Sort Code:</strong> {item.sortCode}
                          </div>
                          <div data-testid={`text-account-number-${item.id}`}>
                            <strong>Account Number:</strong> {item.accountNumber}
                          </div>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setEditingItem(item)}
                          data-testid={`button-edit-${item.id}`}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDelete(item.id)}
                          disabled={deleteMutation.isPending}
                          data-testid={`button-delete-${item.id}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}