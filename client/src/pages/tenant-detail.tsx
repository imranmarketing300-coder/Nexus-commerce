import { useState, useEffect } from "react";
import { useRoute } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, Building2, Users, MessageSquare, CreditCard, History, Settings, Plug } from "lucide-react";
import { SiWhatsapp, SiFacebook, SiInstagram, SiShopify } from "react-icons/si";
import { Link } from "wouter";

const CHANNELS = [
  { id: "whatsapp", name: "WhatsApp", icon: SiWhatsapp, color: "text-green-500" },
  { id: "facebook", name: "Facebook Messenger", icon: SiFacebook, color: "text-blue-500" },
  { id: "instagram", name: "Instagram DM", icon: SiInstagram, color: "text-pink-500" },
  { id: "shopify", name: "Shopify", icon: SiShopify, color: "text-green-600" },
];

export default function TenantDetail() {
  const [matchAdmin, paramsAdmin] = useRoute("/admin/tenants/:id");
  const [matchFounder, paramsFounder] = useRoute("/founder/tenants/:id");
  const tenantId = paramsAdmin?.id || paramsFounder?.id;

  const { data: tenantsData, isLoading: tenantsLoading } = useQuery({ queryKey: ["/api/admin/tenants"] });
  const tenants = Array.isArray(tenantsData) ? tenantsData : [];
  const tenant = tenants.find((t: any) => t.id === Number(tenantId));

  const { data: tenantUsers } = useQuery<any[]>({
    queryKey: ["/api/admin/tenants", tenantId, "users"],
    enabled: !!tenantId,
  });

  const { data: tenantLogs } = useQuery<any[]>({
    queryKey: ["/api/admin/tenants", tenantId, "logs"],
    enabled: !!tenantId,
  });

  const { data: tenantStats } = useQuery<{ conversations: number; users: number; aiTokens: number }>({
    queryKey: ["/api/admin/tenants", tenantId, "stats"],
    enabled: !!tenantId,
  });

  const tenantAllowedChannels = tenant?.allowedChannels || ["whatsapp", "facebook", "instagram", "shopify"];
  const [channels, setChannels] = useState<Record<string, boolean>>({});
  const [aiLimits, setAiLimits] = useState({ tokens: 100000, messages: 5000 });

  useEffect(() => {
    if (tenant) {
      const initial: Record<string, boolean> = {};
      CHANNELS.forEach(ch => {
        initial[ch.id] = tenantAllowedChannels.includes(ch.id);
      });
      setChannels(initial);
    }
  }, [tenant]);

  const isWhatsappOnly = Object.entries(channels).filter(([, enabled]) => enabled).length === 1 && channels.whatsapp;

  const users = Array.isArray(tenantUsers) ? tenantUsers : [];
  const logs = Array.isArray(tenantLogs) ? tenantLogs : [];
  const conversationCount = tenantStats?.conversations || 0;
  const aiTokensUsed = tenantStats?.aiTokens || 0;

  const updateStatusMutation = useMutation({
    mutationFn: async (status: string) => {
      return apiRequest("PATCH", `/api/admin/tenants/${tenantId}/status`, { status });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/tenants"] });
    },
  });

  const updateChannelsMutation = useMutation({
    mutationFn: async (enabledChannels: string[]) => {
      return apiRequest("PATCH", `/api/admin/tenants/${tenantId}/channels`, { channels: enabledChannels });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/tenants"] });
    },
  });

  const handleSaveChannels = () => {
    const enabledChannels = Object.entries(channels)
      .filter(([, enabled]) => enabled)
      .map(([id]) => id);
    updateChannelsMutation.mutate(enabledChannels);
  };

  if (tenantsLoading) {
    return (
      <div className="space-y-6" data-testid="loading-tenant-detail">
        <Skeleton className="h-8 w-48" />
        <div className="grid gap-4 md:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
      </div>
    );
  }

  if (!tenant) {
    return (
      <div className="p-8 text-center text-muted-foreground">
        <Building2 className="w-12 h-12 mx-auto opacity-20 mb-2" />
        <p>Tenant not found</p>
        <Link href="/founder/tenants">
          <Button variant="outline" className="mt-4">Back to Tenants</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="page-tenant-detail">
      <div className="flex items-center gap-4">
        <Link href="/founder/tenants">
          <Button variant="ghost" size="icon" data-testid="button-back">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold" data-testid="text-tenant-name">{tenant.name}</h1>
            <Badge 
              variant={tenant.status === "active" ? "default" : tenant.status === "trial" ? "secondary" : "destructive"}
              data-testid="badge-tenant-status"
            >
              {tenant.status}
            </Badge>
          </div>
          <p className="text-muted-foreground">
            <span data-testid="text-tenant-slug">{tenant.slug}</span> &middot; <span data-testid="text-tenant-plan">{tenant.plan}</span> plan
          </p>
        </div>
        <div className="flex gap-2">
          {tenant.status !== "suspended" && (
            <Button
              variant="destructive"
              onClick={() => updateStatusMutation.mutate("suspended")}
              disabled={updateStatusMutation.isPending}
              data-testid="button-suspend"
            >
              Suspend Tenant
            </Button>
          )}
          {tenant.status === "suspended" && (
            <Button
              onClick={() => updateStatusMutation.mutate("active")}
              disabled={updateStatusMutation.isPending}
              data-testid="button-activate"
            >
              Activate Tenant
            </Button>
          )}
        </div>
      </div>

      <Tabs defaultValue="overview">
        <TabsList data-testid="tabs-tenant">
          <TabsTrigger value="overview" data-testid="tab-overview">Overview</TabsTrigger>
          <TabsTrigger value="channels" data-testid="tab-channels">Channels</TabsTrigger>
          <TabsTrigger value="ai" data-testid="tab-ai">AI Limits</TabsTrigger>
          <TabsTrigger value="users" data-testid="tab-users">Users</TabsTrigger>
          <TabsTrigger value="billing" data-testid="tab-billing">Billing</TabsTrigger>
          <TabsTrigger value="logs" data-testid="tab-logs">Logs</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4 mt-4">
          <div className="grid gap-4 md:grid-cols-4">
            <Card data-testid="card-conversations">
              <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Conversations</CardTitle>
                <MessageSquare className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold" data-testid="text-conversations-count">{conversationCount}</div>
                <p className="text-xs text-muted-foreground">This month</p>
              </CardContent>
            </Card>
            <Card data-testid="card-users">
              <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Users</CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold" data-testid="text-users-count">{users.length}</div>
                <p className="text-xs text-muted-foreground">Active users</p>
              </CardContent>
            </Card>
            <Card data-testid="card-ai-tokens">
              <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">AI Tokens</CardTitle>
                <Settings className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold" data-testid="text-ai-tokens-used">{aiTokensUsed.toLocaleString()}</div>
                <p className="text-xs text-muted-foreground" data-testid="text-ai-tokens-limit">/ {aiLimits.tokens.toLocaleString()} limit</p>
              </CardContent>
            </Card>
            <Card data-testid="card-channels">
              <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Channels</CardTitle>
                <Plug className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold" data-testid="text-channels-count">{Object.values(channels).filter(Boolean).length}</div>
                <p className="text-xs text-muted-foreground">Active channels</p>
              </CardContent>
            </Card>
          </div>

          <Card data-testid="card-plan-management">
            <CardHeader>
              <CardTitle>Plan Management</CardTitle>
              <CardDescription>Upgrade or downgrade tenant subscription</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-4">
                <Select defaultValue={tenant.plan}>
                  <SelectTrigger className="w-48" data-testid="select-plan">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="free" data-testid="option-plan-free">Free</SelectItem>
                    <SelectItem value="pro" data-testid="option-plan-pro">Pro ($99/mo)</SelectItem>
                    <SelectItem value="enterprise" data-testid="option-plan-enterprise">Enterprise ($299/mo)</SelectItem>
                  </SelectContent>
                </Select>
                <Button data-testid="button-update-plan">Update Plan</Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="channels" className="space-y-4 mt-4">
          {isWhatsappOnly && (
            <Card className="border-green-500/50 bg-green-500/5" data-testid="card-whatsapp-only-mode">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-green-600">
                  <SiWhatsapp className="w-5 h-5" />
                  WhatsApp-Only Mode Active
                </CardTitle>
                <CardDescription>This tenant is restricted to WhatsApp Business API only. All other channels are disabled.</CardDescription>
              </CardHeader>
            </Card>
          )}
          <Card data-testid="card-channel-toggles">
            <CardHeader>
              <CardTitle>Channel Access</CardTitle>
              <CardDescription>Enable or disable communication channels for this tenant. Set to WhatsApp-only for restricted access.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {CHANNELS.map((channel) => {
                const Icon = channel.icon;
                return (
                  <div key={channel.id} className="flex items-center justify-between p-4 rounded-lg border" data-testid={`row-channel-${channel.id}`}>
                    <div className="flex items-center gap-3">
                      <div className={`p-2 rounded-lg bg-secondary ${channel.color}`}>
                        <Icon className="w-5 h-5" />
                      </div>
                      <span className="font-medium" data-testid={`text-channel-name-${channel.id}`}>{channel.name}</span>
                    </div>
                    <Switch
                      checked={channels[channel.id] ?? false}
                      onCheckedChange={(v) => setChannels(prev => ({ ...prev, [channel.id]: v }))}
                      data-testid={`switch-channel-${channel.id}`}
                    />
                  </div>
                );
              })}
              <div className="flex justify-end pt-4">
                <Button 
                  onClick={handleSaveChannels}
                  disabled={updateChannelsMutation.isPending}
                  data-testid="button-save-channels"
                >
                  {updateChannelsMutation.isPending ? "Saving..." : "Save Channel Settings"}
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="ai" className="space-y-4 mt-4">
          <Card data-testid="card-ai-limits">
            <CardHeader>
              <CardTitle>AI Usage Limits</CardTitle>
              <CardDescription>Set custom AI limits for this tenant</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="font-medium">Token Limit</span>
                  <span data-testid="text-token-limit-value">{aiLimits.tokens.toLocaleString()}</span>
                </div>
                <Slider
                  value={[aiLimits.tokens]}
                  max={500000}
                  step={1000}
                  onValueChange={(v) => setAiLimits(prev => ({ ...prev, tokens: v[0] }))}
                  data-testid="slider-token-limit"
                />
              </div>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="font-medium">Message Limit</span>
                  <span data-testid="text-message-limit-value">{aiLimits.messages.toLocaleString()}</span>
                </div>
                <Slider
                  value={[aiLimits.messages]}
                  max={50000}
                  step={100}
                  onValueChange={(v) => setAiLimits(prev => ({ ...prev, messages: v[0] }))}
                  data-testid="slider-message-limit"
                />
              </div>
              <Button data-testid="button-save-ai-limits">Save Limits</Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="users" className="space-y-4 mt-4">
          <Card data-testid="card-users-list">
            <CardHeader>
              <CardTitle>Tenant Users</CardTitle>
              <CardDescription>Users in this tenant organization</CardDescription>
            </CardHeader>
            <CardContent>
              {users.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Users className="w-12 h-12 mx-auto opacity-20 mb-2" />
                  <p className="text-sm">No users found for this tenant</p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Role</TableHead>
                      <TableHead>Last Login</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {users.map((user: any) => (
                      <TableRow key={user.id} data-testid={`row-user-${user.id}`}>
                        <TableCell className="font-medium" data-testid={`text-user-name-${user.id}`}>{user.username}</TableCell>
                        <TableCell data-testid={`text-user-email-${user.id}`}>{user.email}</TableCell>
                        <TableCell><Badge variant="outline" data-testid={`badge-user-role-${user.id}`}>{user.role}</Badge></TableCell>
                        <TableCell className="text-muted-foreground" data-testid={`text-user-last-login-${user.id}`}>—</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="billing" className="space-y-4 mt-4">
          <Card data-testid="card-billing-summary">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CreditCard className="w-5 h-5" />
                Billing Summary
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-3">
                <div className="p-4 rounded-lg border" data-testid="card-billing-plan">
                  <div className="text-sm text-muted-foreground">Current Plan</div>
                  <div className="text-xl font-bold capitalize" data-testid="text-billing-plan">{tenant.plan}</div>
                </div>
                <div className="p-4 rounded-lg border" data-testid="card-billing-cost">
                  <div className="text-sm text-muted-foreground">Monthly Cost</div>
                  <div className="text-xl font-bold" data-testid="text-billing-cost">
                    ${tenant.plan === "enterprise" ? "299" : tenant.plan === "pro" ? "99" : "0"}
                  </div>
                </div>
                <div className="p-4 rounded-lg border" data-testid="card-billing-status">
                  <div className="text-sm text-muted-foreground">Payment Status</div>
                  <Badge className="mt-1 bg-green-500/10 text-green-600" data-testid="badge-payment-status">Paid</Badge>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="logs" className="space-y-4 mt-4">
          <Card data-testid="card-tenant-logs">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <History className="w-5 h-5" />
                Activity Logs
              </CardTitle>
              <CardDescription>Recent actions for this tenant</CardDescription>
            </CardHeader>
            <CardContent>
              {logs.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <History className="w-12 h-12 mx-auto opacity-20 mb-2" />
                  <p className="text-sm">No activity logs recorded</p>
                  <p className="text-xs">Logs will appear as actions are performed</p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Action</TableHead>
                      <TableHead>Actor</TableHead>
                      <TableHead>Timestamp</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {logs.map((log: any) => (
                      <TableRow key={log.id} data-testid={`row-log-${log.id}`}>
                        <TableCell className="font-mono text-sm" data-testid={`text-log-action-${log.id}`}>{log.action}</TableCell>
                        <TableCell data-testid={`text-log-actor-${log.id}`}>{log.actor}</TableCell>
                        <TableCell className="text-muted-foreground" data-testid={`text-log-timestamp-${log.id}`}>{log.timestamp}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
