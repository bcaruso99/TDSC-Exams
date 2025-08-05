import { useState, useEffect } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/authUtils";
import { useAuth } from "@/hooks/useAuth";
import { Settings, Clock, Coffee, Utensils, Percent } from "lucide-react";

export default function SystemSettings() {
  const { toast } = useToast();
  const { user, isLoading } = useAuth();
  const [breakDuration, setBreakDuration] = useState("");
  const [lunchDuration, setLunchDuration] = useState("");
  const [cashbackPercentage, setCashbackPercentage] = useState("");

  // Check if user is system admin
  useEffect(() => {
    if (!isLoading && (!user || user.role !== 'system_admin')) {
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
  }, [user, isLoading, toast]);

  // Fetch current system settings
  const { data: settings, isLoading: settingsLoading } = useQuery({
    queryKey: ["/api/admin/system-settings"],
    enabled: !!user && user.role === 'system_admin',
    retry: false,
  });

  // Set default values when settings are loaded
  useEffect(() => {
    if (settings) {
      const breakSetting = settings.find((s: any) => s.key === 'default_break_duration');
      const lunchSetting = settings.find((s: any) => s.key === 'default_lunch_duration');
      const cashbackSetting = settings.find((s: any) => s.key === 'default_cashback_percentage');
      
      setBreakDuration(breakSetting?.value || '30');
      setLunchDuration(lunchSetting?.value || '60');
      setCashbackPercentage(cashbackSetting?.value || '15');
    }
  }, [settings]);

  const updateSettingMutation = useMutation({
    mutationFn: async ({ key, value, description }: { key: string; value: string; description: string }) => {
      const res = await apiRequest(`/api/admin/system-settings/${key}`, 'PUT', {
        value,
        description,
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/system-settings"] });
      toast({
        title: "Success",
        description: "Settings updated successfully",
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
        description: "Failed to update settings",
        variant: "destructive",
      });
    },
  });

  const handleSaveBreakDuration = () => {
    const duration = parseInt(breakDuration);
    if (isNaN(duration) || duration < 5 || duration > 120) {
      toast({
        title: "Invalid Duration",
        description: "Break duration must be between 5 and 120 minutes",
        variant: "destructive",
      });
      return;
    }

    updateSettingMutation.mutate({
      key: 'default_break_duration',
      value: breakDuration,
      description: 'Default duration for break slots in minutes',
    });
  };

  const handleSaveLunchDuration = () => {
    const duration = parseInt(lunchDuration);
    if (isNaN(duration) || duration < 15 || duration > 180) {
      toast({
        title: "Invalid Duration",
        description: "Lunch duration must be between 15 and 180 minutes",
        variant: "destructive",
      });
      return;
    }

    updateSettingMutation.mutate({
      key: 'default_lunch_duration',
      value: lunchDuration,
      description: 'Default duration for lunch slots in minutes',
    });
  };

  const handleSaveCashbackPercentage = () => {
    const percentage = parseFloat(cashbackPercentage);
    if (isNaN(percentage) || percentage < 0 || percentage > 100) {
      toast({
        title: "Invalid Percentage",
        description: "Cashback percentage must be between 0 and 100",
        variant: "destructive",
      });
      return;
    }

    updateSettingMutation.mutate({
      key: 'default_cashback_percentage',
      value: cashbackPercentage,
      description: 'Default cashback percentage for eligible timetables',
    });
  };

  if (isLoading || settingsLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading system settings...</p>
        </div>
      </div>
    );
  }

  if (!user || user.role !== 'system_admin') {
    return null; // Will redirect via useEffect
  }

  return (
    <div className="container mx-auto px-6 py-8">
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <Settings className="h-8 w-8 text-blue-600" />
          <h1 className="text-3xl font-bold text-gray-900">System Settings</h1>
        </div>
        <p className="text-gray-600">
          Configure system-wide default settings for timetable management.
        </p>
      </div>

      <div className="grid gap-6 max-w-2xl">
        {/* Break Duration Settings */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Coffee className="h-5 w-5 text-orange-600" />
              Default Break Duration
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-gray-600">
              Set the default duration for break slots when creating new breaks in timetables.
            </p>
            <div className="flex items-end gap-4">
              <div className="flex-1">
                <Label htmlFor="break-duration">Duration (minutes)</Label>
                <Input
                  id="break-duration"
                  type="number"
                  min="5"
                  max="120"
                  value={breakDuration}
                  onChange={(e) => setBreakDuration(e.target.value)}
                  placeholder="30"
                  data-testid="input-default-break-duration"
                />
                <p className="text-xs text-gray-500 mt-1">Must be between 5 and 120 minutes</p>
              </div>
              <Button
                onClick={handleSaveBreakDuration}
                disabled={updateSettingMutation.isPending}
                data-testid="button-save-break-duration"
              >
                {updateSettingMutation.isPending ? "Saving..." : "Save"}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Lunch Duration Settings */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Utensils className="h-5 w-5 text-green-600" />
              Default Lunch Duration
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-gray-600">
              Set the default duration for lunch break slots when creating new lunch breaks in timetables.
            </p>
            <div className="flex items-end gap-4">
              <div className="flex-1">
                <Label htmlFor="lunch-duration">Duration (minutes)</Label>
                <Input
                  id="lunch-duration"
                  type="number"
                  min="15"
                  max="180"
                  value={lunchDuration}
                  onChange={(e) => setLunchDuration(e.target.value)}
                  placeholder="60"
                  data-testid="input-default-lunch-duration"
                />
                <p className="text-xs text-gray-500 mt-1">Must be between 15 and 180 minutes</p>
              </div>
              <Button
                onClick={handleSaveLunchDuration}
                disabled={updateSettingMutation.isPending}
                data-testid="button-save-lunch-duration"
              >
                {updateSettingMutation.isPending ? "Saving..." : "Save"}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Cashback Percentage Settings */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Percent className="h-5 w-5 text-purple-600" />
              Default Cashback Percentage
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-gray-600">
              Set the default cashback percentage applied to eligible timetables when cashback is enabled.
            </p>
            <div className="flex items-end gap-4">
              <div className="flex-1">
                <Label htmlFor="cashback-percentage">Percentage (%)</Label>
                <Input
                  id="cashback-percentage"
                  type="number"
                  min="0"
                  max="100"
                  step="0.1"
                  value={cashbackPercentage}
                  onChange={(e) => setCashbackPercentage(e.target.value)}
                  placeholder="15"
                  data-testid="input-default-cashback-percentage"
                />
                <p className="text-xs text-gray-500 mt-1">Must be between 0 and 100 percent</p>
              </div>
              <Button
                onClick={handleSaveCashbackPercentage}
                disabled={updateSettingMutation.isPending}
                data-testid="button-save-cashback-percentage"
              >
                {updateSettingMutation.isPending ? "Saving..." : "Save"}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Information Card */}
        <Card className="bg-blue-50 border-blue-200">
          <CardContent className="pt-6">
            <div className="flex items-start gap-3">
              <Clock className="h-5 w-5 text-blue-600 mt-0.5" />
              <div>
                <h3 className="font-medium text-blue-900 mb-2">How Default Durations Work</h3>
                <div className="text-sm text-blue-800 space-y-1">
                  <p>• These settings provide default values when creating new break and lunch slots</p>
                  <p>• Schools can still customize individual slot durations when needed</p>
                  <p>• Changes only affect newly created slots, not existing ones</p>
                  <p>• All schools will see these defaults when building timetables</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}