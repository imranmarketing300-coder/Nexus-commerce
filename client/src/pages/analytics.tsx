import { Link, useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { 
  TrendingUp, 
  MessageSquare, 
  Star, 
  RotateCcw,
  BarChart3,
  FileText,
  ArrowUpRight,
  ArrowDownRight
} from "lucide-react";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, BarChart, Bar } from "recharts";

const revenueData = [
  { name: "Mon", revenue: 180500 },
  { name: "Tue", revenue: 220000 },
  { name: "Wed", revenue: 195000 },
  { name: "Thu", revenue: 280000 },
  { name: "Fri", revenue: 310000 },
  { name: "Sat", revenue: 275000 },
  { name: "Sun", revenue: 240000 },
];

const channelData = [
  { name: "WhatsApp", value: 460, color: "#25D366" },
  { name: "Instagram", value: 210, color: "#E4405F" },
  { name: "Paid Meta", value: 350, color: "#0084FF" },
  { name: "Google", value: 120, color: "#4285F4" },
];

const csatData = [
  { rating: "5 Stars", count: 89 },
  { rating: "4 Stars", count: 52 },
  { rating: "3 Stars", count: 18 },
  { rating: "2 Stars", count: 4 },
  { rating: "1 Star", count: 1 },
];

export default function Analytics() {
  const [location] = useLocation();

  const tabs = [
    { label: "Overview", href: "/analytics", icon: BarChart3 },
    { label: "Reports", href: "/analytics/reports", icon: FileText },
  ];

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
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs text-muted-foreground font-medium">Today's Revenue</p>
                <p className="text-2xl font-bold mt-1">$21,805</p>
                <div className="flex items-center gap-1 mt-1">
                  <ArrowUpRight className="w-3 h-3 text-green-500" />
                  <span className="text-xs text-green-600 font-medium">+18% vs yesterday</span>
                </div>
              </div>
              <div className="w-10 h-10 rounded-lg bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                <TrendingUp className="w-5 h-5 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/50" data-testid="kpi-conversations">
          <CardContent className="p-4">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs text-muted-foreground font-medium">Conversations Resolved</p>
                <p className="text-2xl font-bold mt-1">164</p>
                <div className="flex items-center gap-1 mt-1">
                  <span className="text-xs text-muted-foreground">SLA met on 96%</span>
                </div>
              </div>
              <div className="w-10 h-10 rounded-lg bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                <MessageSquare className="w-5 h-5 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/50" data-testid="kpi-csat">
          <CardContent className="p-4">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs text-muted-foreground font-medium">Average CSAT</p>
                <p className="text-2xl font-bold mt-1 flex items-center gap-1">
                  4.4 <Star className="w-5 h-5 fill-amber-400 text-amber-400" />
                </p>
                <div className="flex items-center gap-1 mt-1">
                  <span className="text-xs text-muted-foreground">Latest 7 days</span>
                </div>
              </div>
              <div className="w-10 h-10 rounded-lg bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center">
                <Star className="w-5 h-5 text-amber-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/50" data-testid="kpi-cancellation">
          <CardContent className="p-4">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs text-muted-foreground font-medium">Cancellation / Return</p>
                <p className="text-2xl font-bold mt-1">8.2% / 5.6%</p>
                <div className="flex items-center gap-1 mt-1">
                  <ArrowDownRight className="w-3 h-3 text-green-500" />
                  <span className="text-xs text-green-600 font-medium">-2% this week</span>
                </div>
              </div>
              <div className="w-10 h-10 rounded-lg bg-red-100 dark:bg-red-900/30 flex items-center justify-center">
                <RotateCcw className="w-5 h-5 text-red-600" />
              </div>
            </div>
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
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/50" data-testid="chart-channels">
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-semibold">Orders by Channel</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64 flex items-center justify-center">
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
          </div>
        </CardContent>
      </Card>

      {/* Channel Performance Table */}
      <Card className="border-border/50" data-testid="table-channel-performance">
        <CardHeader className="pb-2">
          <CardTitle className="text-base font-semibold">Channel Performance</CardTitle>
        </CardHeader>
        <CardContent>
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
                <tr className="border-b border-border/50">
                  <td className="py-3 px-2">
                    <div className="flex items-center gap-2">
                      Paid Meta – Purchase
                      <Badge variant="secondary" className="text-[10px]">paid_meta_retarg</Badge>
                    </div>
                  </td>
                  <td className="text-right py-3 px-2 font-medium">350</td>
                  <td className="text-right py-3 px-2 font-medium">$62,000</td>
                  <td className="text-right py-3 px-2">$177</td>
                  <td className="text-right py-3 px-2 text-red-500">8%</td>
                  <td className="text-right py-3 px-2 text-amber-500">6%</td>
                  <td className="text-right py-3 px-2">4.1</td>
                  <td className="text-right py-3 px-2 text-green-600 font-medium">95%</td>
                </tr>
                <tr className="border-b border-border/50">
                  <td className="py-3 px-2">
                    <div className="flex items-center gap-2">
                      Google Search
                      <Badge variant="secondary" className="text-[10px]">google_search_brand</Badge>
                    </div>
                  </td>
                  <td className="text-right py-3 px-2 font-medium">120</td>
                  <td className="text-right py-3 px-2 font-medium">$21,000</td>
                  <td className="text-right py-3 px-2">$175</td>
                  <td className="text-right py-3 px-2 text-green-600">5%</td>
                  <td className="text-right py-3 px-2 text-green-600">4%</td>
                  <td className="text-right py-3 px-2">4.3</td>
                  <td className="text-right py-3 px-2 text-green-600 font-medium">98%</td>
                </tr>
                <tr className="border-b border-border/50">
                  <td className="py-3 px-2">
                    <div className="flex items-center gap-2">
                      Instagram DM – Organic
                      <Badge variant="secondary" className="text-[10px]">organic_ig_dm</Badge>
                    </div>
                  </td>
                  <td className="text-right py-3 px-2 font-medium">210</td>
                  <td className="text-right py-3 px-2 font-medium">$35,000</td>
                  <td className="text-right py-3 px-2">$167</td>
                  <td className="text-right py-3 px-2 text-red-500">12%</td>
                  <td className="text-right py-3 px-2 text-red-500">9%</td>
                  <td className="text-right py-3 px-2">4.0</td>
                  <td className="text-right py-3 px-2 text-amber-500">92%</td>
                </tr>
                <tr>
                  <td className="py-3 px-2">
                    <div className="flex items-center gap-2">
                      WhatsApp – Broadcast
                      <Badge variant="secondary" className="text-[10px]">whatsapp_campaign</Badge>
                    </div>
                  </td>
                  <td className="text-right py-3 px-2 font-medium">460</td>
                  <td className="text-right py-3 px-2 font-medium">$78,000</td>
                  <td className="text-right py-3 px-2">$170</td>
                  <td className="text-right py-3 px-2 text-amber-500">7%</td>
                  <td className="text-right py-3 px-2 text-green-600">4%</td>
                  <td className="text-right py-3 px-2">4.6</td>
                  <td className="text-right py-3 px-2 text-green-600 font-medium">99%</td>
                </tr>
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
