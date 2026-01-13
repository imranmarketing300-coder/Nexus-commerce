import { Link, useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useQuery } from "@tanstack/react-query";
import { 
  BarChart3,
  FileText,
  Download,
  Calendar,
  Users,
  Truck,
  Clock,
  TrendingUp,
  Loader2
} from "lucide-react";

export default function AnalyticsReports() {
  const [location] = useLocation();

  const { data: agentPerformance, isLoading: loadingAgents } = useQuery<any[]>({
    queryKey: ["/api/analytics/agent-performance"],
  });

  const { data: courierPerformance, isLoading: loadingCouriers } = useQuery<any[]>({
    queryKey: ["/api/analytics/courier-performance"],
  });

  const tabs = [
    { label: "Overview", href: "/analytics", icon: BarChart3 },
    { label: "Reports", href: "/analytics/reports", icon: FileText },
  ];

  const reports = [
    {
      id: 1,
      title: "Agent Performance Report",
      description: "Detailed breakdown of response times, resolution rates, and CSAT scores by agent",
      icon: Users,
      lastGenerated: "Available on-demand",
      type: "Weekly",
    },
    {
      id: 2,
      title: "Courier Performance Report",
      description: "Delivery metrics, RTO rates, and on-time delivery percentages by courier",
      icon: Truck,
      lastGenerated: "Available on-demand",
      type: "Monthly",
    },
    {
      id: 3,
      title: "SLA Compliance Report",
      description: "First response and resolution time compliance across all channels",
      icon: Clock,
      lastGenerated: "Available on-demand",
      type: "Daily",
    },
    {
      id: 4,
      title: "Revenue Attribution Report",
      description: "Revenue breakdown by channel, campaign source, and customer segment",
      icon: TrendingUp,
      lastGenerated: "Available on-demand",
      type: "Weekly",
    },
  ];

  return (
    <div className="space-y-6 animate-enter" data-testid="page-analytics-reports">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold font-display">CX & Commerce Analytics</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Generate and download detailed performance reports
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

      {/* Agent Performance Table */}
      <Card className="border-border/50" data-testid="table-agent-performance">
        <CardHeader className="pb-2 flex flex-row items-center justify-between gap-4">
          <CardTitle className="text-base font-semibold">Agent Performance</CardTitle>
          <Button variant="outline" size="sm" className="text-xs" data-testid="button-export-agent">
            <Download className="w-3 h-3 mr-1" /> Export CSV
          </Button>
        </CardHeader>
        <CardContent>
          {loadingAgents ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
            </div>
          ) : !agentPerformance || agentPerformance.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No agent performance data yet. Add agents to your team to track their metrics.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left py-3 px-2 font-medium text-muted-foreground">Agent</th>
                    <th className="text-right py-3 px-2 font-medium text-muted-foreground">Conversations</th>
                    <th className="text-right py-3 px-2 font-medium text-muted-foreground">First Response</th>
                    <th className="text-right py-3 px-2 font-medium text-muted-foreground">Resolution Time</th>
                    <th className="text-right py-3 px-2 font-medium text-muted-foreground">CSAT</th>
                    <th className="text-right py-3 px-2 font-medium text-muted-foreground">SLA Met</th>
                  </tr>
                </thead>
                <tbody>
                  {agentPerformance.map((agent, index) => (
                    <tr key={agent.id} className={index < agentPerformance.length - 1 ? "border-b border-border/50" : ""}>
                      <td className="py-3 px-2 font-medium">{agent.name}</td>
                      <td className="text-right py-3 px-2">{agent.conversations}</td>
                      <td className={cn("text-right py-3 px-2", agent.firstResponseTime === "0m 0s" ? "" : "text-green-600")}>{agent.firstResponseTime}</td>
                      <td className="text-right py-3 px-2">{agent.resolutionTime}</td>
                      <td className="text-right py-3 px-2 font-medium">{agent.csat}</td>
                      <td className={cn("text-right py-3 px-2 font-medium", agent.slaMet >= 95 ? "text-green-600" : agent.slaMet >= 90 ? "text-amber-500" : "")}>{agent.slaMet}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Courier Performance Table */}
      <Card className="border-border/50" data-testid="table-courier-performance">
        <CardHeader className="pb-2 flex flex-row items-center justify-between gap-4">
          <CardTitle className="text-base font-semibold">Courier / Shipper Performance</CardTitle>
          <Button variant="outline" size="sm" className="text-xs" data-testid="button-export-courier">
            <Download className="w-3 h-3 mr-1" /> Export CSV
          </Button>
        </CardHeader>
        <CardContent>
          {loadingCouriers ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
            </div>
          ) : !courierPerformance || courierPerformance.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No courier data yet. Orders with courier information will appear here.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left py-3 px-2 font-medium text-muted-foreground">Courier</th>
                    <th className="text-right py-3 px-2 font-medium text-muted-foreground">Orders</th>
                    <th className="text-right py-3 px-2 font-medium text-muted-foreground">Delivered</th>
                    <th className="text-right py-3 px-2 font-medium text-muted-foreground">RTO %</th>
                    <th className="text-right py-3 px-2 font-medium text-muted-foreground">Avg Days</th>
                    <th className="text-right py-3 px-2 font-medium text-muted-foreground">On-Time</th>
                  </tr>
                </thead>
                <tbody>
                  {courierPerformance.map((courier, index) => (
                    <tr key={courier.courier} className={index < courierPerformance.length - 1 ? "border-b border-border/50" : ""}>
                      <td className="py-3 px-2 font-medium">{courier.courier}</td>
                      <td className="text-right py-3 px-2">{courier.orders}</td>
                      <td className="text-right py-3 px-2">{courier.delivered}</td>
                      <td className={cn("text-right py-3 px-2", courier.rtoRate > 10 ? "text-red-500" : courier.rtoRate > 7 ? "text-amber-500" : "text-green-600")}>{courier.rtoRate}%</td>
                      <td className="text-right py-3 px-2">{courier.avgDays}</td>
                      <td className={cn("text-right py-3 px-2 font-medium", courier.onTimeRate >= 92 ? "text-green-600" : courier.onTimeRate >= 85 ? "text-amber-500" : "text-red-500")}>{courier.onTimeRate}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Available Reports */}
      <div>
        <h2 className="text-lg font-semibold mb-4">Available Reports</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {reports.map((report) => (
            <Card key={report.id} className="border-border/50 hover-elevate cursor-pointer" data-testid={`report-card-${report.id}`}>
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                    <report.icon className="w-5 h-5 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <h3 className="font-semibold text-sm">{report.title}</h3>
                      <Badge variant="secondary" className="text-[10px] shrink-0">{report.type}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground line-clamp-2 mb-2">{report.description}</p>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                        <Calendar className="w-3 h-3" /> {report.lastGenerated}
                      </span>
                      <Button variant="outline" size="sm" className="h-6 text-[10px] px-2">
                        <Download className="w-3 h-3 mr-1" /> Download
                      </Button>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
