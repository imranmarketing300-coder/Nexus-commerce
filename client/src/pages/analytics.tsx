import { Link, useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { useQuery } from "@tanstack/react-query";
import { 
  TrendingUp, 
  MessageSquare, 
  Star, 
  RotateCcw,
  BarChart3,
  FileText,
  ArrowUpRight,
  ArrowDownRight,
  Loader2
} from "lucide-react";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, BarChart, Bar } from "recharts";

const CHANNEL_COLORS: Record<string, string> = {
  whatsapp: "#25D366",
  instagram: "#E4405F",
  facebook: "#0084FF",
  shopify: "#5C6AC4",
  meta: "#0084FF",
  google: "#4285F4",
  default: "#00916E"
};

export default function Analytics() {
  const [location] = useLocation();

  const { data: overview, isLoading: loadingOverview } = useQuery<{
    todayRevenue: number;
    yesterdayRevenue: number;
    conversationsResolved: number;
    slaMet: number;
    avgCsat: number;
    cancellationRate: number;
    returnRate: number;
  }>({
    queryKey: ["/api/analytics/overview"],
  });

  const { data: revenueHistory, isLoading: loadingRevenue } = useQuery<{ date: string; revenue: number }[]>({
    queryKey: ["/api/analytics/revenue-history"],
  });

  const { data: ordersByChannel, isLoading: loadingChannels } = useQuery<{ channel: string; count: number; revenue: number }[]>({
    queryKey: ["/api/analytics/orders-by-channel"],
  });

  const { data: csatDistribution, isLoading: loadingCsat } = useQuery<{ rating: number; count: number }[]>({
    queryKey: ["/api/analytics/csat-distribution"],
  });

  const { data: channelPerformance, isLoading: loadingPerformance } = useQuery<any[]>({
    queryKey: ["/api/analytics/channel-performance"],
  });

  const tabs = [
    { label: "Overview", href: "/analytics", icon: BarChart3 },
    { label: "Reports", href: "/analytics/reports", icon: FileText },
  ];

  const revenueData = revenueHistory?.map(item => ({
    name: item.date,
    revenue: item.revenue
  })) || [];

  const channelData = ordersByChannel?.map(item => ({
    name: item.channel.charAt(0).toUpperCase() + item.channel.slice(1),
    value: item.count,
    color: CHANNEL_COLORS[item.channel.toLowerCase()] || CHANNEL_COLORS.default
  })) || [];

  const csatData = csatDistribution?.map(item => ({
    rating: `${item.rating} Stars`,
    count: item.count
  })).reverse() || [];

  const revenueChange = overview && overview.yesterdayRevenue > 0
    ? Math.round(((overview.todayRevenue - overview.yesterdayRevenue) / overview.yesterdayRevenue) * 100)
    : 0;

  return (
    <div className="space-y-6 animate-enter" data-testid="page-analytics">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold font-display">CX & Commerce Analytics</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Real-time insights powered by your conversation, order, and engagement data
          </p>
        </div>
        <div className="flex items-center gap-2 bg-secondary/50 rounded-lg p-1">
          {tabs.map((tab) => (
            <Link key={tab.href} href={tab.href}>
              <div
                className={cn(
                  "flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-all cursor-pointer",
                  location === tab.href
                    ? "bg-card text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                )}
                data-testid={`tab-${tab.label.toLowerCase()}`}
              >
                <tab.icon className="w-4 h-4" />
                {tab.label}
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-border/50" data-testid="kpi-revenue">
          <CardContent className="p-4">
            {loadingOverview ? (
              <div className="flex items-center justify-center h-20">
                <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
              </div>
            ) : (
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs text-muted-foreground font-medium">Today's Revenue</p>
                  <p className="text-2xl font-bold mt-1">${(overview?.todayRevenue || 0).toLocaleString()}</p>
                  <div className="flex items-center gap-1 mt-1">
                    {revenueChange >= 0 ? (
                      <>
                        <ArrowUpRight className="w-3 h-3 text-green-500" />
                        <span className="text-xs text-green-600 font-medium">+{revenueChange}% vs yesterday</span>
                      </>
                    ) : (
                      <>
                        <ArrowDownRight className="w-3 h-3 text-red-500" />
                        <span className="text-xs text-red-600 font-medium">{revenueChange}% vs yesterday</span>
                      </>
                    )}
                  </div>
                </div>
                <div className="w-10 h-10 rounded-lg bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                  <TrendingUp className="w-5 h-5 text-green-600" />
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="border-border/50" data-testid="kpi-conversations">
          <CardContent className="p-4">
            {loadingOverview ? (
              <div className="flex items-center justify-center h-20">
                <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
              </div>
            ) : (
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs text-muted-foreground font-medium">Conversations Resolved</p>
                  <p className="text-2xl font-bold mt-1">{overview?.conversationsResolved || 0}</p>
                  <div className="flex items-center gap-1 mt-1">
                    <span className="text-xs text-muted-foreground">SLA met on {overview?.slaMet || 0}%</span>
                  </div>
                </div>
                <div className="w-10 h-10 rounded-lg bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                  <MessageSquare className="w-5 h-5 text-blue-600" />
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="border-border/50" data-testid="kpi-csat">
          <CardContent className="p-4">
            {loadingOverview ? (
              <div className="flex items-center justify-center h-20">
                <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
              </div>
            ) : (
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs text-muted-foreground font-medium">Average CSAT</p>
                  <p className="text-2xl font-bold mt-1 flex items-center gap-1">
                    {overview?.avgCsat || 0} <Star className="w-5 h-5 fill-amber-400 text-amber-400" />
                  </p>
                  <div className="flex items-center gap-1 mt-1">
                    <span className="text-xs text-muted-foreground">Latest 7 days</span>
                  </div>
                </div>
                <div className="w-10 h-10 rounded-lg bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center">
                  <Star className="w-5 h-5 text-amber-600" />
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="border-border/50" data-testid="kpi-cancellation">
          <CardContent className="p-4">
            {loadingOverview ? (
              <div className="flex items-center justify-center h-20">
                <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
              </div>
            ) : (
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs text-muted-foreground font-medium">Cancellation / Return</p>
                  <p className="text-2xl font-bold mt-1">{overview?.cancellationRate || 0}% / {overview?.returnRate || 0}%</p>
                  <div className="flex items-center gap-1 mt-1">
                    <span className="text-xs text-muted-foreground">All-time rates</span>
                  </div>
                </div>
                <div className="w-10 h-10 rounded-lg bg-red-100 dark:bg-red-900/30 flex items-center justify-center">
                  <RotateCcw className="w-5 h-5 text-red-600" />
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="border-border/50" data-testid="chart-revenue">
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-semibold">Revenue Trend (7 Days)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              {loadingRevenue ? (
                <div className="flex items-center justify-center h-full">
                  <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
                </div>
              ) : revenueData.length === 0 ? (
                <div className="flex items-center justify-center h-full text-muted-foreground">
                  No revenue data yet. Connect your channels to start tracking.
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={revenueData}>
                    <defs>
                      <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#00916E" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#00916E" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="name" tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" />
                    <YAxis tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" tickFormatter={(v) => `$${(v/1000).toFixed(0)}k`} />
                    <Tooltip 
                      contentStyle={{ 
                        background: "hsl(var(--card))", 
                        border: "1px solid hsl(var(--border))",
                        borderRadius: "8px"
                      }}
                      formatter={(value: number) => [`$${value.toLocaleString()}`, "Revenue"]}
                    />
                    <Area type="monotone" dataKey="revenue" stroke="#00916E" strokeWidth={2} fill="url(#revenueGradient)" />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/50" data-testid="chart-channels">
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-semibold">Orders by Channel</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64 flex items-center justify-center">
              {loadingChannels ? (
                <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
              ) : channelData.length === 0 ? (
                <div className="text-muted-foreground text-center">
                  No order data yet. Connect your channels to start tracking.
                </div>
              ) : (
                <div className="flex items-center gap-8">
                  <ResponsiveContainer width={180} height={180}>
                    <PieChart>
                      <Pie
                        data={channelData}
                        cx="50%"
                        cy="50%"
                        innerRadius={50}
                        outerRadius={80}
                        paddingAngle={3}
                        dataKey="value"
                      >
                        {channelData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip 
                        contentStyle={{ 
                          background: "hsl(var(--card))", 
                          border: "1px solid hsl(var(--border))",
                          borderRadius: "8px"
                        }}
                        formatter={(value: number) => [`${value} orders`, ""]}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="space-y-2">
                    {channelData.map((channel) => (
                      <div key={channel.name} className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full" style={{ backgroundColor: channel.color }} />
                        <span className="text-sm text-muted-foreground">{channel.name}</span>
                        <span className="text-sm font-semibold ml-auto">{channel.value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* CSAT Distribution */}
      <Card className="border-border/50" data-testid="chart-csat">
        <CardHeader className="pb-2">
          <CardTitle className="text-base font-semibold">CSAT Distribution</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-48">
            {loadingCsat ? (
              <div className="flex items-center justify-center h-full">
                <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
              </div>
            ) : csatData.every(d => d.count === 0) ? (
              <div className="flex items-center justify-center h-full text-muted-foreground">
                No CSAT data yet. Customer feedback will appear here.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={csatData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
                  <XAxis type="number" tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" />
                  <YAxis type="category" dataKey="rating" tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" width={70} />
                  <Tooltip 
                    contentStyle={{ 
                      background: "hsl(var(--card))", 
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "8px"
                    }}
                    formatter={(value: number) => [`${value} responses`, ""]}
                  />
                  <Bar dataKey="count" fill="#00916E" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Channel Performance Table */}
      <Card className="border-border/50" data-testid="table-channel-performance">
        <CardHeader className="pb-2">
          <CardTitle className="text-base font-semibold">Channel Performance</CardTitle>
        </CardHeader>
        <CardContent>
          {loadingPerformance ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
            </div>
          ) : !channelPerformance || channelPerformance.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No channel performance data yet. Connect your channels and start receiving orders.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left py-3 px-2 font-medium text-muted-foreground">Channel / Source</th>
                    <th className="text-right py-3 px-2 font-medium text-muted-foreground">Orders</th>
                    <th className="text-right py-3 px-2 font-medium text-muted-foreground">Revenue</th>
                    <th className="text-right py-3 px-2 font-medium text-muted-foreground">AOV</th>
                    <th className="text-right py-3 px-2 font-medium text-muted-foreground">Cancel %</th>
                    <th className="text-right py-3 px-2 font-medium text-muted-foreground">Return %</th>
                    <th className="text-right py-3 px-2 font-medium text-muted-foreground">CSAT</th>
                    <th className="text-right py-3 px-2 font-medium text-muted-foreground">SLA</th>
                  </tr>
                </thead>
                <tbody>
                  {channelPerformance.map((row, index) => (
                    <tr key={index} className={index < channelPerformance.length - 1 ? "border-b border-border/50" : ""}>
                      <td className="py-3 px-2">
                        <div className="flex items-center gap-2">
                          {row.source}
                          <Badge variant="secondary" className="text-[10px]">{row.source?.toLowerCase().replace(/\s+/g, '_')}</Badge>
                        </div>
                      </td>
                      <td className="text-right py-3 px-2 font-medium">{row.orders}</td>
                      <td className="text-right py-3 px-2 font-medium">${row.revenue?.toLocaleString()}</td>
                      <td className="text-right py-3 px-2">${row.aov}</td>
                      <td className={cn("text-right py-3 px-2", row.cancelRate > 10 ? "text-red-500" : row.cancelRate > 7 ? "text-amber-500" : "text-green-600")}>{row.cancelRate}%</td>
                      <td className={cn("text-right py-3 px-2", row.returnRate > 8 ? "text-red-500" : row.returnRate > 5 ? "text-amber-500" : "text-green-600")}>{row.returnRate}%</td>
                      <td className="text-right py-3 px-2">{row.csat}</td>
                      <td className={cn("text-right py-3 px-2 font-medium", row.sla >= 95 ? "text-green-600" : row.sla >= 90 ? "text-amber-500" : "text-red-500")}>{row.sla}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
