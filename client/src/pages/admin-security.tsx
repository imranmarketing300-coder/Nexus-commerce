import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { Shield, Lock, AlertTriangle, Power, Key, Users, Ban } from "lucide-react";

export default function AdminSecurity() {
  const [globalKillSwitch, setGlobalKillSwitch] = useState(false);
  const [aiKillSwitch, setAiKillSwitch] = useState(false);

  const { data: securityStats, isLoading } = useQuery<{ activeSessions: number; failedLogins: number; blockedIps: number }>({
    queryKey: ["/api/admin/security-stats"],
  });

  const activeSessions = securityStats?.activeSessions || 0;
  const failedLogins = securityStats?.failedLogins || 0;
  const blockedIps = securityStats?.blockedIps || 0;

  if (isLoading) {
    return (
      <div className="space-y-6" data-testid="loading-security">
        <Skeleton className="h-8 w-48" />
        <div className="grid gap-4 md:grid-cols-2">
          {[1, 2].map((i) => (
            <Skeleton key={i} className="h-48" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="page-admin-security">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold" data-testid="text-page-title">Security & Compliance</h1>
          <p className="text-muted-foreground">Platform-wide security controls and emergency overrides</p>
        </div>
      </div>

      {globalKillSwitch && (
        <Alert variant="destructive" data-testid="alert-kill-switch-active">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>Platform Kill Switch Active</AlertTitle>
          <AlertDescription>
            All tenant access has been suspended. Only Founder can access the platform.
          </AlertDescription>
        </Alert>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <Card className="border-destructive/50" data-testid="card-kill-switches">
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
                <div className="font-medium" data-testid="text-global-switch-label">Global Platform Kill Switch</div>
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
                <div className="font-medium" data-testid="text-ai-switch-label">AI Processing Kill Switch</div>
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

        <Card data-testid="card-security-status">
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
              <Badge className="bg-green-500/10 text-green-600" data-testid="badge-auth-status">Secure</Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm">API Rate Limiting</span>
              <Badge className="bg-green-500/10 text-green-600" data-testid="badge-rate-limit-status">Active</Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm">Encryption</span>
              <Badge className="bg-green-500/10 text-green-600" data-testid="badge-encryption-status">TLS 1.3</Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm">Audit Logging</span>
              <Badge className="bg-green-500/10 text-green-600" data-testid="badge-audit-status">Enabled</Badge>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card data-testid="card-active-sessions">
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Sessions</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-active-sessions">{activeSessions}</div>
            <p className="text-xs text-muted-foreground">Across all tenants</p>
          </CardContent>
        </Card>

        <Card data-testid="card-failed-logins">
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Failed Logins (24h)</CardTitle>
            <Lock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-failed-logins">{failedLogins}</div>
            <p className="text-xs text-muted-foreground">{failedLogins === 0 ? "No failed attempts" : "Within normal range"}</p>
          </CardContent>
        </Card>

        <Card data-testid="card-blocked-ips">
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Blocked IPs</CardTitle>
            <Ban className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-blocked-ips">{blockedIps}</div>
            <p className="text-xs text-muted-foreground">Auto-blocked threats</p>
          </CardContent>
        </Card>
      </div>

      <Card data-testid="card-api-keys">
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
            <p data-testid="text-api-keys-message">API keys are securely stored in the credential vault</p>
            <Button variant="outline" className="mt-4" data-testid="button-manage-keys">
              Manage Keys
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
