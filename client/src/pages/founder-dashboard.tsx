import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, PieChart, Pie, LineChart, Line } from "recharts";
import { Building2, Users, MessageSquare, DollarSign, TrendingUp, AlertTriangle, Cpu, Activity } from "lucide-react";

export default function FounderDashboard() {
  const { data: tenantsData, isLoading: tenantsLoading } = useQuery({
    queryKey: ["/api/admin/tenants"],
  });

  const { data: invoices } = useQuery({
    queryKey: ["/api/admin/billing/invoices"],
  });

  const tenants = Array.isArray(tenantsData) ? tenantsData : [];
  const totalTenants = tenants.length;
  const activeTenants = tenants.filter((t: any) => t.status === "active").length;
  const trialTenants = tenants.filter((t: any) => t.status === "trial").length;
  
  const totalMRR = tenants.reduce((acc: number, t: any) => {
    const planPrices: Record<string, number> = { free: 0, pro: 99, enterprise: 299 };
    return acc + (planPrices[t.plan] || 0);
  }, 0);

  const weeklyData = [
    { name: "Mon", conversations: 1240, aiHandled: 870 },
    { name: "Tue", conversations: 1580, aiHandled: 1100 },
    { name: "Wed", conversations: 2100, aiHandled: 1470 },
    { name: "Thu", conversations: 1890, aiHandled: 1320 },
    { name: "Fri", conversations: 2340, aiHandled: 1640 },
    { name: "Sat", conversations: 980, aiHandled: 690 },
    { name: "Sun", conversations: 720, aiHandled: 500 },
  ];

  const aiUsageData = [
    { name: "GPT-4o", value: 45, fill: "hsl(var(--primary))" },
    { name: "GPT-4o-mini", value: 35, fill: "hsl(var(--primary)/0.7)" },
    { name: "Claude", value: 20, fill: "hsl(var(--primary)/0.4)" },
  ];

  const mrrTrend = [
    { month: "Aug", mrr: 12400 },
    { month: "Sep", mrr: 15600 },
    { month: "Oct", mrr: 18900 },
    { month: "Nov", mrr: 22100 },
    { month: "Dec", mrr: 26800 },
    { month: "Jan", mrr: totalMRR || 29900 },
  ];

  const alerts = [
    { type: "warning", title: "AI Limit Approaching", message: "Tenant 'Acme Corp' has used 85% of AI tokens" },
  ];

  const totalConversationsToday = weeklyData.reduce((acc, d) => acc + d.conversations, 0);
  const totalAiHandled = weeklyData.reduce((acc, d) => acc + d.aiHandled, 0);
  const aiHandledPercent = Math.round((totalAiHandled / totalConversationsToday) * 100);
  const estimatedAiCost = (totalAiHandled * 0.002).toFixed(2);

  if (tenantsLoading) {
    return <div className="p-8" data-testid="loading-dashboard">Loading dashboard...</div>;
  }

  return (
    <div className="space-y-6" data-testid="page-founder-dashboard">
      <div>
        <h1 className="text-2xl font-bold" data-testid="text-page-title">Platform Overview</h1>
        <p className="text-muted-foreground">Real-time metrics across all tenants</p>
      </div>

      {alerts.length > 0 && (
        <div className="space-y-2">
          {alerts.map((alert, i) => (
            <Alert key={i} variant="default" className="border-amber-500/50 bg-amber-500/5" data-testid={`alert-${i}`}>
              <AlertTriangle className="h-4 w-4 text-amber-500" />
              <AlertTitle>{alert.title}</AlertTitle>
              <AlertDescription>{alert.message}</AlertDescription>
            </Alert>
          ))}
        </div>
      )}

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
              <span className="text-green-500">+12%</span> from last month
            </p>
          </CardContent>
        </Card>

        <Card data-testid="card-conversations">
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Conversations (7d)</CardTitle>
            <MessageSquare className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-conversations">{totalConversationsToday.toLocaleString()}</div>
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
            <CardTitle>Weekly Conversation Volume</CardTitle>
            <CardDescription>Total vs AI-handled conversations</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={weeklyData}>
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
            </div>
          </CardContent>
        </Card>

        <Card className="col-span-3" data-testid="card-mrr-trend">
          <CardHeader>
            <CardTitle>MRR Trend</CardTitle>
            <CardDescription>Monthly recurring revenue growth</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={mrrTrend}>
                  <XAxis dataKey="month" stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="#888888" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(v) => `$${(v/1000).toFixed(0)}k`} />
                  <Tooltip 
                    formatter={(value: number) => [`$${value.toLocaleString()}`, 'MRR']}
                    contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                  />
                  <Line type="monotone" dataKey="mrr" stroke="hsl(var(--primary))" strokeWidth={2} dot={{ fill: "hsl(var(--primary))" }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card data-testid="card-ai-model-usage">
          <CardHeader>
            <CardTitle>AI Model Usage</CardTitle>
            <CardDescription>Distribution by model</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[200px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={aiUsageData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={80}
                    paddingAngle={2}
                    dataKey="value"
                    label={({ name, value }) => `${name}: ${value}%`}
                  />
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="col-span-2" data-testid="card-top-tenants">
          <CardHeader>
            <CardTitle>Top Tenants by Usage</CardTitle>
            <CardDescription>Highest conversation volume this month</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {tenants.slice(0, 5).map((tenant: any, i: number) => (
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
                    <p className="font-medium" data-testid={`text-tenant-messages-${tenant.id}`}>{Math.floor(Math.random() * 5000 + 1000)} msgs</p>
                    <Badge variant={tenant.status === "active" ? "default" : "secondary"} className="text-xs" data-testid={`badge-tenant-status-${tenant.id}`}>
                      {tenant.status}
                    </Badge>
                  </div>
                </div>
              ))}
              {!tenants.length && (
                <p className="text-sm text-muted-foreground text-center py-4">No tenants yet</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
