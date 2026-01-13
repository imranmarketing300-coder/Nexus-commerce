import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Shield, Lock, AlertTriangle, Power, Key, Users, Activity, Ban } from "lucide-react";

export default function AdminSecurity() {
  const [globalKillSwitch, setGlobalKillSwitch] = useState(false);
  const [aiKillSwitch, setAiKillSwitch] = useState(false);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Security & Compliance</h1>
          <p className="text-muted-foreground">Platform-wide security controls and emergency overrides</p>
        </div>
      </div>

      {globalKillSwitch && (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>Platform Kill Switch Active</AlertTitle>
          <AlertDescription>
            All tenant access has been suspended. Only Founder can access the platform.
          </AlertDescription>
        </Alert>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <Card className="border-destructive/50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-destructive">
              <Power className="w-5 h-5" />
              Emergency Kill Switches
            </CardTitle>
            <CardDescription>Use only in critical situations. All actions are audit logged.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between p-4 rounded-lg border border-destructive/30 bg-destructive/5">
              <div className="space-y-1">
                <div className="font-medium">Global Platform Kill Switch</div>
                <div className="text-sm text-muted-foreground">Suspends ALL tenant access immediately</div>
              </div>
              <Switch
                checked={globalKillSwitch}
                onCheckedChange={setGlobalKillSwitch}
                className="data-[state=checked]:bg-destructive"
                data-testid="switch-global-kill"
              />
            </div>

            <div className="flex items-center justify-between p-4 rounded-lg border border-amber-500/30 bg-amber-500/5">
              <div className="space-y-1">
                <div className="font-medium">AI Processing Kill Switch</div>
                <div className="text-sm text-muted-foreground">Disables all AI features, falls back to human agents</div>
              </div>
              <Switch
                checked={aiKillSwitch}
                onCheckedChange={setAiKillSwitch}
                className="data-[state=checked]:bg-amber-500"
                data-testid="switch-ai-kill"
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="w-5 h-5" />
              Security Status
            </CardTitle>
            <CardDescription>Current platform security posture</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm">Authentication</span>
              <Badge className="bg-green-500/10 text-green-600">Secure</Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm">API Rate Limiting</span>
              <Badge className="bg-green-500/10 text-green-600">Active</Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm">Encryption</span>
              <Badge className="bg-green-500/10 text-green-600">TLS 1.3</Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm">Audit Logging</span>
              <Badge className="bg-green-500/10 text-green-600">Enabled</Badge>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Sessions</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">12</div>
            <p className="text-xs text-muted-foreground">Across all tenants</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Failed Logins (24h)</CardTitle>
            <Lock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">3</div>
            <p className="text-xs text-muted-foreground">Within normal range</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Blocked IPs</CardTitle>
            <Ban className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">0</div>
            <p className="text-xs text-muted-foreground">Auto-blocked threats</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Key className="w-5 h-5" />
            API Key Management
          </CardTitle>
          <CardDescription>Manage platform-level API credentials</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-muted-foreground">
            <Key className="w-12 h-12 mx-auto opacity-20 mb-2" />
            <p>All API keys are securely stored in the credential vault</p>
            <Button variant="outline" className="mt-4" data-testid="button-manage-keys">
              Manage Keys
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
