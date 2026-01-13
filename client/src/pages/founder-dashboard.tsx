import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line } from "recharts";
import { Building2, Users, MessageSquare, DollarSign, TrendingUp, Cpu, Activity } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

export default function FounderDashboard() {
  const { data: tenantsData, isLoading: tenantsLoading } = useQuery({
    queryKey: ["/api/admin/tenants"],
  });

  const { data: invoices } = useQuery({
    queryKey: ["/api/admin/billing/invoices"],
  });

  const { data: platformStats } = useQuery<{ totalConversations: number; totalMessages: number; aiHandledCount: number }>({
    queryKey: ["/api/admin/platform-stats"],
  });

  const tenants = Array.isArray(tenantsData) ? tenantsData : [];
  const totalTenants = tenants.length;
  const activeTenants = tenants.filter((t: any) => t.status === "active").length;
  const trialTenants = tenants.filter((t: any) => t.status === "trial").length;
  
  const totalMRR = tenants.reduce((acc: number, t: any) => {
    const planPrices: Record<string, number> = { free: 0, pro: 99, enterprise: 299 };
    return acc + (planPrices[t.plan] || 0);
  }, 0);

  const totalConversations = platformStats?.totalConversations || 0;
  const aiHandledCount = platformStats?.aiHandledCount || 0;
  const aiHandledPercent = totalConversations > 0 
    ? Math.round((aiHandledCount / totalConversations) * 100) 
    : 0;
  const estimatedAiCost = (aiHandledCount * 0.002).toFixed(2);

  if (tenantsLoading) {
    return (
      <div className="space-y-6" data-testid="loading-dashboard">
        <Skeleton className="h-8 w-48" />
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-32" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="page-founder-dashboard">
      <div>
        <h1 className="text-2xl font-bold" data-testid="text-page-title">Platform Overview</h1>
        <p className="text-muted-foreground">Real-time metrics across all tenants</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card data-testid="card-total-tenants">
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Tenants</CardTitle>
            <Building2 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-total-tenants">{totalTenants}</div>
            <div className="flex gap-2 mt-1">
              <Badge variant="secondary" className="text-xs" data-testid="badge-active-tenants">{activeTenants} active</Badge>
              <Badge variant="outline" className="text-xs" data-testid="badge-trial-tenants">{trialTenants} trial</Badge>
            </div>
          </CardContent>
        </Card>

        <Card data-testid="card-mrr">
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Monthly Recurring Revenue</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-mrr">${totalMRR.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground flex items-center gap-1">
              <TrendingUp className="h-3 w-3 text-green-500" />
              Based on active subscriptions
            </p>
          </CardContent>
        </Card>

        <Card data-testid="card-conversations">
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Conversations</CardTitle>
            <MessageSquare className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-conversations">{totalConversations.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">Across all tenants</p>
          </CardContent>
        </Card>

        <Card data-testid="card-ai-usage">
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">AI Handled</CardTitle>
            <Cpu className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-ai-handled">{aiHandledPercent}%</div>
            <p className="text-xs text-muted-foreground">Est. cost: ${estimatedAiCost}</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        <Card className="col-span-4" data-testid="card-conversation-chart">
          <CardHeader>
            <CardTitle>Conversation Volume</CardTitle>
            <CardDescription>Platform-wide conversation activity</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[300px] flex items-center justify-center">
              {totalConversations === 0 ? (
                <div className="text-center text-muted-foreground">
                  <Activity className="w-12 h-12 mx-auto opacity-20 mb-2" />
                  <p className="text-sm">No conversation data yet</p>
                  <p className="text-xs">Data will appear when tenants start using the platform</p>
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={[{ name: "Total", conversations: totalConversations, aiHandled: aiHandledCount }]}>
                    <XAxis dataKey="name" stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
                    <YAxis stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
                    <Tooltip 
                      cursor={{ fill: 'transparent' }}
                      contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                    />
                    <Bar dataKey="conversations" name="Total" fill="hsl(var(--primary)/0.3)" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="aiHandled" name="AI Handled" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="col-span-3" data-testid="card-mrr-trend">
          <CardHeader>
            <CardTitle>Revenue Overview</CardTitle>
            <CardDescription>Current monthly recurring revenue</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[300px] flex items-center justify-center">
              {totalMRR === 0 ? (
                <div className="text-center text-muted-foreground">
                  <DollarSign className="w-12 h-12 mx-auto opacity-20 mb-2" />
                  <p className="text-sm">No revenue data yet</p>
                  <p className="text-xs">Revenue will appear when tenants upgrade to paid plans</p>
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={[{ month: "Current", mrr: totalMRR }]}>
                    <XAxis dataKey="month" stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
                    <YAxis stroke="#888888" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(v) => `$${v}`} />
                    <Tooltip 
                      formatter={(value: number) => [`$${value.toLocaleString()}`, 'MRR']}
                      contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                    />
                    <Line type="monotone" dataKey="mrr" stroke="hsl(var(--primary))" strokeWidth={2} dot={{ fill: "hsl(var(--primary))" }} />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card data-testid="card-top-tenants">
        <CardHeader>
          <CardTitle>All Tenants</CardTitle>
          <CardDescription>Registered organizations on the platform</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {tenants.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Building2 className="w-12 h-12 mx-auto opacity-20 mb-2" />
                <p className="text-sm">No tenants registered yet</p>
                <p className="text-xs">Create your first tenant to get started</p>
              </div>
            ) : (
              tenants.slice(0, 5).map((tenant: any, i: number) => (
                <div key={tenant.id} className="flex items-center justify-between" data-testid={`row-tenant-${tenant.id}`}>
                  <div className="flex items-center gap-3">
                    <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-primary text-sm font-bold">
                      {i + 1}
                    </div>
                    <div>
                      <p className="font-medium" data-testid={`text-tenant-name-${tenant.id}`}>{tenant.name}</p>
                      <p className="text-xs text-muted-foreground">{tenant.plan} plan</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <Badge variant={tenant.status === "active" ? "default" : "secondary"} className="text-xs" data-testid={`badge-tenant-status-${tenant.id}`}>
                      {tenant.status}
                    </Badge>
                  </div>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
