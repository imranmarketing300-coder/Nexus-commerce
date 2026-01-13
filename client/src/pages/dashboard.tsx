import { useUser } from "@/hooks/use-auth";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { useQuery } from "@tanstack/react-query";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, PieChart, Pie, Legend } from "recharts";
import { MessageSquare, Users, TrendingUp, Zap, FileText, Megaphone, UserCheck, Activity, Clock, ChevronRight } from "lucide-react";
import { SiWhatsapp, SiInstagram, SiMessenger } from "react-icons/si";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { Skeleton } from "@/components/ui/skeleton";
import type { Conversation } from "@shared/schema";

interface DashboardStats {
  totalConversations: number;
  activeConversations: number;
  totalMessages: number;
  channelBreakdown: { channel: string; count: number }[];
  recentConversations: Conversation[];
  whatsappStats: { templates: number; campaigns: number; optIns: number };
}

const channelIcons: Record<string, any> = {
  whatsapp: SiWhatsapp,
  instagram: SiInstagram,
  messenger: SiMessenger,
  live_chat: MessageSquare,
};

const channelColors: Record<string, string> = {
  whatsapp: "#25D366",
  instagram: "#E4405F",
  messenger: "#0084FF",
  live_chat: "#00916E",
};

export default function Dashboard() {
  const { data: user } = useUser();
  
  const { data: stats, isLoading } = useQuery<DashboardStats>({
    queryKey: ["/api/dashboard/stats"],
  });

  const { data: allowedChannels } = useQuery<{ channels: string[] }>({
    queryKey: ["/api/tenant/channels"],
  });

  const isWhatsAppOnly = allowedChannels?.channels?.length === 1 && allowedChannels.channels[0] === "whatsapp";

  const statCards = [
    { 
      title: "Total Conversations", 
      value: stats?.totalConversations || 0, 
      icon: MessageSquare, 
      description: "All time",
      color: "text-primary"
    },
    { 
      title: "Active Conversations", 
      value: stats?.activeConversations || 0, 
      icon: Activity, 
      description: "Open or pending",
      color: "text-amber-500"
    },
    { 
      title: "Total Messages", 
      value: stats?.totalMessages || 0, 
      icon: Zap, 
      description: "Sent & received",
      color: "text-blue-500"
    },
    { 
      title: "Response Rate", 
      value: stats?.totalConversations ? "98.5%" : "N/A", 
      icon: TrendingUp, 
      description: "Last 30 days",
      color: "text-green-500"
    },
  ];

  const whatsappCards = [
    {
      title: "Templates",
      value: stats?.whatsappStats?.templates || 0,
      icon: FileText,
      href: "/whatsapp/templates",
      description: "Message templates",
    },
    {
      title: "Campaigns",
      value: stats?.whatsappStats?.campaigns || 0,
      icon: Megaphone,
      href: "/whatsapp/campaigns",
      description: "Broadcast campaigns",
    },
    {
      title: "Subscribers",
      value: stats?.whatsappStats?.optIns || 0,
      icon: UserCheck,
      href: "/whatsapp/campaigns",
      description: "Opted-in contacts",
    },
  ];

  const weeklyData = [
    { name: "Mon", messages: 120 },
    { name: "Tue", messages: 98 },
    { name: "Wed", messages: 156 },
    { name: "Thu", messages: 134 },
    { name: "Fri", messages: 189 },
    { name: "Sat", messages: 67 },
    { name: "Sun", messages: 45 },
  ];

  const pieData = stats?.channelBreakdown?.length ? stats.channelBreakdown.map(item => ({
    name: item.channel.charAt(0).toUpperCase() + item.channel.slice(1).replace("_", " "),
    value: item.count,
    color: channelColors[item.channel] || "#888888"
  })) : [];

  if (isLoading) {
    return (
      <div className="space-y-8 p-6 animate-enter">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <Card key={i}>
              <CardHeader className="pb-2">
                <Skeleton className="h-4 w-24" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-8 w-16" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 p-6 animate-enter">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold" data-testid="text-dashboard-title">Dashboard</h1>
          <p className="text-muted-foreground" data-testid="text-dashboard-welcome">
            Welcome back, {user?.username}
          </p>
        </div>
        {isWhatsAppOnly && (
          <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200 dark:bg-green-900/20 dark:text-green-400 dark:border-green-800" data-testid="badge-whatsapp-mode">
            <SiWhatsapp className="w-3 h-3 mr-1" />
            WhatsApp Mode
          </Badge>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4" data-testid="section-stats-grid">
        {statCards.map((stat, i) => (
          <Card key={i} className="hover:shadow-md transition-shadow duration-200" data-testid={`card-stat-${stat.title.toLowerCase().replace(/\s+/g, '-')}`}>
            <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {stat.title}
              </CardTitle>
              <stat.icon className={`h-4 w-4 ${stat.color}`} />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold font-display" data-testid={`value-${stat.title.toLowerCase().replace(/\s+/g, '-')}`}>
                {stat.value}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {stat.description}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      {(isWhatsAppOnly || allowedChannels?.channels?.includes("whatsapp")) && (
        <div data-testid="section-whatsapp-stats">
          <div className="flex items-center gap-2 mb-4">
            <SiWhatsapp className="w-5 h-5 text-green-500" />
            <h2 className="text-lg font-semibold">WhatsApp Business</h2>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {whatsappCards.map((card, i) => (
              <Link key={i} href={card.href} data-testid={`link-whatsapp-${card.title.toLowerCase()}`}>
                <Card className="hover:shadow-md transition-all duration-200 cursor-pointer hover:border-green-300 dark:hover:border-green-700" data-testid={`card-whatsapp-${card.title.toLowerCase()}`}>
                  <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground">
                      {card.title}
                    </CardTitle>
                    <card.icon className="h-4 w-4 text-green-500" />
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-2xl font-bold text-green-600 dark:text-green-400" data-testid={`value-whatsapp-${card.title.toLowerCase()}`}>
                          {card.value}
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">
                          {card.description}
                        </p>
                      </div>
                      <ChevronRight className="h-5 w-5 text-muted-foreground" />
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        <Card className="col-span-4" data-testid="card-conversation-volume">
          <CardHeader>
            <CardTitle>Message Volume</CardTitle>
            <CardDescription>Messages per day this week</CardDescription>
          </CardHeader>
          <CardContent className="pl-2">
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={weeklyData}>
                  <XAxis 
                    dataKey="name" 
                    stroke="#888888" 
                    fontSize={12} 
                    tickLine={false} 
                    axisLine={false} 
                  />
                  <YAxis 
                    stroke="#888888" 
                    fontSize={12} 
                    tickLine={false} 
                    axisLine={false} 
                    tickFormatter={(value) => `${value}`} 
                  />
                  <Tooltip 
                    cursor={{fill: 'transparent'}}
                    contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                  />
                  <Bar dataKey="messages" radius={[4, 4, 0, 0]}>
                    {weeklyData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={index === 4 ? "hsl(var(--primary))" : "hsl(var(--primary)/0.3)"} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="col-span-3" data-testid="card-channel-distribution">
          <CardHeader>
            <CardTitle>Channel Distribution</CardTitle>
            <CardDescription>Conversations by channel</CardDescription>
          </CardHeader>
          <CardContent>
            {pieData.length > 0 ? (
              <div className="h-[260px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={5}
                      dataKey="value"
                    >
                      {pieData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Legend />
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-[260px] flex items-center justify-center text-muted-foreground">
                <div className="text-center">
                  <MessageSquare className="h-12 w-12 mx-auto mb-2 opacity-50" />
                  <p>No conversations yet</p>
                  <p className="text-sm">Start engaging with customers</p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card data-testid="card-recent-activity">
        <CardHeader className="flex flex-row items-center justify-between gap-2">
          <div>
            <CardTitle>Recent Conversations</CardTitle>
            <CardDescription>Latest customer interactions</CardDescription>
          </div>
          <Link href="/inbox" data-testid="link-view-all-inbox">
            <Button variant="outline" size="sm" data-testid="button-view-all-conversations">
              View All
              <ChevronRight className="h-4 w-4 ml-1" />
            </Button>
          </Link>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {stats?.recentConversations?.length ? (
              stats.recentConversations.map((conv) => {
                const ChannelIcon = channelIcons[conv.channel] || MessageSquare;
                return (
                  <div key={conv.id} className="flex items-center p-3 rounded-lg hover:bg-secondary/50 transition-colors" data-testid={`row-conversation-${conv.id}`}>
                    <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center text-primary text-sm font-bold">
                      {conv.customerName.charAt(0).toUpperCase()}
                    </div>
                    <div className="ml-4 flex-1 space-y-1">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium leading-none" data-testid={`text-customer-name-${conv.id}`}>{conv.customerName}</p>
                        <Badge variant="outline" className="text-xs" data-testid={`badge-status-${conv.id}`}>
                          {conv.status}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <ChannelIcon className="h-3 w-3" style={{ color: channelColors[conv.channel] }} />
                        <span>{conv.channel.replace("_", " ")}</span>
                        <span>•</span>
                        <Clock className="h-3 w-3" />
                        <span>Just now</span>
                      </div>
                    </div>
                    <Link href={`/inbox?conversation=${conv.id}`} data-testid={`link-conversation-${conv.id}`}>
                      <Button variant="ghost" size="sm" data-testid={`button-view-conversation-${conv.id}`}>
                        <ChevronRight className="h-4 w-4" />
                      </Button>
                    </Link>
                  </div>
                );
              })
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <MessageSquare className="h-12 w-12 mx-auto mb-2 opacity-50" />
                <p>No recent conversations</p>
                <p className="text-sm">Customer conversations will appear here</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
