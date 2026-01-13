import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { History, Search, Shield, UserCog, Settings, AlertTriangle } from "lucide-react";
import { format } from "date-fns";

const MOCK_LOGS = [
  { id: 1, action: "tenant.created", entityType: "tenant", userId: 1, createdAt: new Date().toISOString(), changes: { name: "Acme Corp" } },
  { id: 2, action: "user.login", entityType: "user", userId: 1, createdAt: new Date(Date.now() - 3600000).toISOString(), changes: null },
  { id: 3, action: "integration.enabled", entityType: "integration", userId: 1, createdAt: new Date(Date.now() - 7200000).toISOString(), changes: { type: "whatsapp" } },
  { id: 4, action: "tenant.suspended", entityType: "tenant", userId: 1, createdAt: new Date(Date.now() - 86400000).toISOString(), changes: { tenantId: 2 } },
];

const actionIcons: Record<string, any> = {
  "tenant.created": Settings,
  "user.login": UserCog,
  "integration.enabled": Shield,
  "tenant.suspended": AlertTriangle,
};

const actionColors: Record<string, string> = {
  "tenant.created": "bg-green-500/10 text-green-600",
  "user.login": "bg-blue-500/10 text-blue-600",
  "integration.enabled": "bg-purple-500/10 text-purple-600",
  "tenant.suspended": "bg-red-500/10 text-red-600",
};

export default function AdminAudit() {
  const totalEvents = MOCK_LOGS.length;
  const loginEvents = MOCK_LOGS.filter(l => l.action.includes("login")).length;
  const configEvents = MOCK_LOGS.filter(l => l.action.includes("created") || l.action.includes("enabled")).length;
  const securityEvents = MOCK_LOGS.filter(l => l.action.includes("suspended")).length;

  return (
    <div className="space-y-6" data-testid="page-admin-audit">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold" data-testid="text-page-title">Audit Logs</h1>
          <p className="text-muted-foreground">Immutable record of all platform actions</p>
        </div>
      </div>

      <div className="flex items-center gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search logs..." className="pl-9" data-testid="input-search-logs" />
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card data-testid="card-total-events">
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Events</CardTitle>
            <History className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-total-events">{totalEvents}</div>
            <p className="text-xs text-muted-foreground">Last 30 days</p>
          </CardContent>
        </Card>

        <Card data-testid="card-login-events">
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Login Events</CardTitle>
            <UserCog className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-login-events">{loginEvents}</div>
            <p className="text-xs text-muted-foreground">Authentication events</p>
          </CardContent>
        </Card>

        <Card data-testid="card-config-events">
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Config Changes</CardTitle>
            <Settings className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-config-events">{configEvents}</div>
            <p className="text-xs text-muted-foreground">System modifications</p>
          </CardContent>
        </Card>

        <Card data-testid="card-security-events">
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Security Events</CardTitle>
            <AlertTriangle className="h-4 w-4 text-amber-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-security-events">{securityEvents}</div>
            <p className="text-xs text-muted-foreground">Suspensions & alerts</p>
          </CardContent>
        </Card>
      </div>

      <Card data-testid="card-activity-timeline">
        <CardHeader>
          <CardTitle>Activity Timeline</CardTitle>
          <CardDescription>Chronological record of all platform events</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Timestamp</TableHead>
                <TableHead>Action</TableHead>
                <TableHead>Entity</TableHead>
                <TableHead>Actor</TableHead>
                <TableHead>Details</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {MOCK_LOGS.map((log) => {
                const Icon = actionIcons[log.action] || History;
                return (
                  <TableRow key={log.id} data-testid={`row-log-${log.id}`}>
                    <TableCell className="text-muted-foreground text-sm" data-testid={`text-log-timestamp-${log.id}`}>
                      {format(new Date(log.createdAt), "MMM d, h:mm a")}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <div className={`p-1.5 rounded ${actionColors[log.action] || "bg-secondary"}`}>
                          <Icon className="w-3 h-3" />
                        </div>
                        <span className="font-mono text-sm" data-testid={`text-log-action-${log.id}`}>{log.action}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" data-testid={`badge-log-entity-${log.id}`}>{log.entityType}</Badge>
                    </TableCell>
                    <TableCell data-testid={`text-log-actor-${log.id}`}>User #{log.userId}</TableCell>
                    <TableCell className="text-sm text-muted-foreground" data-testid={`text-log-details-${log.id}`}>
                      {log.changes ? JSON.stringify(log.changes) : "—"}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
