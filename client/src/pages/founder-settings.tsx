import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Settings, Bell, Shield, Database, Globe, Mail } from "lucide-react";

export default function FounderSettings() {
  const [settings, setSettings] = useState({
    platformName: "NexusCommerce",
    supportEmail: "support@nexuscommerce.com",
    defaultTimezone: "UTC",
    maintenanceMode: false,
    signupsEnabled: true,
    requireEmailVerification: true,
    allowTrialExtensions: true,
    maxTrialDays: 14,
    alertOnNewTenant: true,
    alertOnPaymentFailed: true,
    alertOnAiLimitExceeded: true,
    dailyDigest: true,
  });

  const updateSetting = (key: string, value: any) => {
    setSettings(prev => ({ ...prev, [key]: value }));
  };

  return (
    <div className="space-y-6" data-testid="page-founder-settings">
      <div>
        <h1 className="text-2xl font-bold" data-testid="text-page-title">Platform Settings</h1>
        <p className="text-muted-foreground">Configure global platform behavior and preferences</p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card data-testid="card-general-settings">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Settings className="w-5 h-5" />
              General Settings
            </CardTitle>
            <CardDescription>Basic platform configuration</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Platform Name</label>
              <Input
                value={settings.platformName}
                onChange={(e) => updateSetting("platformName", e.target.value)}
                data-testid="input-platform-name"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Support Email</label>
              <Input
                value={settings.supportEmail}
                onChange={(e) => updateSetting("supportEmail", e.target.value)}
                data-testid="input-support-email"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Default Timezone</label>
              <Select value={settings.defaultTimezone} onValueChange={(v) => updateSetting("defaultTimezone", v)}>
                <SelectTrigger data-testid="select-timezone">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="UTC" data-testid="option-timezone-utc">UTC</SelectItem>
                  <SelectItem value="America/New_York" data-testid="option-timezone-et">Eastern Time</SelectItem>
                  <SelectItem value="America/Los_Angeles" data-testid="option-timezone-pt">Pacific Time</SelectItem>
                  <SelectItem value="Europe/London" data-testid="option-timezone-london">London</SelectItem>
                  <SelectItem value="Asia/Singapore" data-testid="option-timezone-singapore">Singapore</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        <Card data-testid="card-access-settings">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="w-5 h-5" />
              Access Control
            </CardTitle>
            <CardDescription>Signup and authentication settings</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <div className="font-medium">Allow New Signups</div>
                <div className="text-sm text-muted-foreground">Enable tenant self-registration</div>
              </div>
              <Switch
                checked={settings.signupsEnabled}
                onCheckedChange={(v) => updateSetting("signupsEnabled", v)}
                data-testid="switch-signups"
              />
            </div>
            <Separator />
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <div className="font-medium">Email Verification</div>
                <div className="text-sm text-muted-foreground">Require email verification for new users</div>
              </div>
              <Switch
                checked={settings.requireEmailVerification}
                onCheckedChange={(v) => updateSetting("requireEmailVerification", v)}
                data-testid="switch-email-verification"
              />
            </div>
            <Separator />
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <div className="font-medium">Maintenance Mode</div>
                <div className="text-sm text-muted-foreground">Block all tenant access temporarily</div>
              </div>
              <Switch
                checked={settings.maintenanceMode}
                onCheckedChange={(v) => updateSetting("maintenanceMode", v)}
                className="data-[state=checked]:bg-amber-500"
                data-testid="switch-maintenance"
              />
            </div>
          </CardContent>
        </Card>

        <Card data-testid="card-trial-settings">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Database className="w-5 h-5" />
              Trial Configuration
            </CardTitle>
            <CardDescription>Default trial settings for new tenants</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <div className="font-medium">Allow Trial Extensions</div>
                <div className="text-sm text-muted-foreground">Let admins extend trials manually</div>
              </div>
              <Switch
                checked={settings.allowTrialExtensions}
                onCheckedChange={(v) => updateSetting("allowTrialExtensions", v)}
                data-testid="switch-trial-extensions"
              />
            </div>
            <Separator />
            <div className="space-y-2">
              <label className="text-sm font-medium">Default Trial Duration (days)</label>
              <Input
                type="number"
                value={settings.maxTrialDays}
                onChange={(e) => updateSetting("maxTrialDays", parseInt(e.target.value))}
                data-testid="input-trial-days"
              />
            </div>
          </CardContent>
        </Card>

        <Card data-testid="card-notification-settings">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bell className="w-5 h-5" />
              Notifications
            </CardTitle>
            <CardDescription>Alert and notification preferences</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <div className="font-medium">New Tenant Alerts</div>
                <div className="text-sm text-muted-foreground">Notify when a new tenant signs up</div>
              </div>
              <Switch
                checked={settings.alertOnNewTenant}
                onCheckedChange={(v) => updateSetting("alertOnNewTenant", v)}
                data-testid="switch-alert-new-tenant"
              />
            </div>
            <Separator />
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <div className="font-medium">Payment Failed Alerts</div>
                <div className="text-sm text-muted-foreground">Notify on subscription payment failures</div>
              </div>
              <Switch
                checked={settings.alertOnPaymentFailed}
                onCheckedChange={(v) => updateSetting("alertOnPaymentFailed", v)}
                data-testid="switch-alert-payment"
              />
            </div>
            <Separator />
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <div className="font-medium">AI Limit Exceeded</div>
                <div className="text-sm text-muted-foreground">Notify when tenants exceed AI limits</div>
              </div>
              <Switch
                checked={settings.alertOnAiLimitExceeded}
                onCheckedChange={(v) => updateSetting("alertOnAiLimitExceeded", v)}
                data-testid="switch-alert-ai"
              />
            </div>
            <Separator />
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <div className="font-medium">Daily Digest Email</div>
                <div className="text-sm text-muted-foreground">Receive daily summary of platform activity</div>
              </div>
              <Switch
                checked={settings.dailyDigest}
                onCheckedChange={(v) => updateSetting("dailyDigest", v)}
                data-testid="switch-daily-digest"
              />
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="flex justify-end gap-2">
        <Button variant="outline" data-testid="button-cancel">Cancel</Button>
        <Button data-testid="button-save-settings">Save Settings</Button>
      </div>
    </div>
  );
}
