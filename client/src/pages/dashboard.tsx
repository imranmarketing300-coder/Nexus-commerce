import { useUser } from "@/hooks/use-auth";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { useQuery } from "@tanstack/react-query";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, PieChart, Pie, Legend, AreaChart, Area } from "recharts";
import { MessageSquare, Users, TrendingUp, Zap, FileText, Megaphone, UserCheck, Activity, Clock, ChevronRight, ArrowUpRight, ArrowDownRight, Target, ShoppingCart } from "lucide-react";
import { SiWhatsapp, SiInstagram, SiMessenger, SiFacebook, SiShopify } from "react-icons/si";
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
  facebook: SiFacebook,
  shopify: SiShopify,
  live_chat: MessageSquare,
};

const channelColors: Record<string, string> = {
  whatsapp: "#25D366",
  instagram: "#E4405F",
  messenger: "#0084FF",
  facebook: "#1877F2",
  shopify: "#96BF48",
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

  const quickActions = [
    { title: "Conversational Marketing", desc: "WhatsApp CTA, broadcast, profiling", icon: Megaphone, color: "bg-blue-500", href: "/whatsapp/campaigns" },
    { title: "Conversational Commerce", desc: "Automation, orders, sales", icon: ShoppingCart, color: "bg-green-500", href: "/shopify/orders" },
    { title: "Conversational Support", desc: "Shared inbox, chatbot, CSAT", icon: MessageSquare, color: "bg-purple-500", href: "/inbox" },
    { title: "Conversational Sales", desc: "Live chat, loyalty, re-engagement", icon: Target, color: "bg-orange-500", href: "/inbox" },
  ];

  const statCards = [
    { 
      title: "Total Conversations", 
      value: stats?.totalConversations || 0, 
      icon: MessageSquare, 
      change: "+12%",
      trend: "up",
      color: "text-primary bg-primary/10"
    },
    { 
      title: "Active Conversations", 
      value: stats?.activeConversations || 0, 
      icon: Activity, 
      change: "+5%",
      trend: "up",
      color: "text-amber-500 bg-amber-500/10"
    },
    { 
      title: "Total Messages", 
      value: stats?.totalMessages || 0, 
      icon: Zap, 
      change: "+18%",
      trend: "up",
      color: "text-blue-500 bg-blue-500/10"
    },
    { 
      title: "Response Rate", 
      value: stats?.totalConversations ? "98.5%" : "N/A", 
      icon: TrendingUp, 
      change: "+2.3%",
      trend: "up",
      color: "text-green-500 bg-green-500/10"
    },
  ];

  const whatsappCards = [
    { title: "Templates", value: stats?.whatsappStats?.templates || 0, icon: FileText, href: "/whatsapp/templates" },
    { title: "Campaigns", value: stats?.whatsappStats?.campaigns || 0, icon: Megaphone, href: "/whatsapp/campaigns" },
    { title: "Subscribers", value: stats?.whatsappStats?.optIns || 0, icon: UserCheck, href: "/whatsapp/campaigns" },
  ];

  const weeklyData = [
    { name: "Mon", messages: 120, conversations: 45 },
    { name: "Tue", messages: 98, conversations: 38 },
    { name: "Wed", messages: 156, conversations: 62 },
    { name: "Thu", messages: 134, conversations: 51 },
    { name: "Fri", messages: 189, conversations: 78 },
    { name: "Sat", messages: 67, conversations: 28 },
    { name: "Sun", messages: 45, conversations: 19 },
  ];

  const pieData = stats?.channelBreakdown?.length ? stats.channelBreakdown.map(item => ({
    name: item.channel.charAt(0).toUpperCase() + item.channel.slice(1).replace("_", " "),
    value: item.count,
    color: channelColors[item.channel] || "#888888"
  })) : [];

  if (isLoading) {
    return (
      <div className="space-y-8 animate-enter">
        <Skeleton className="h-8 w-64" />
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-32" />)}
        </div>
        <div className="grid gap-4 md:grid-cols-4">
          {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-40" />)}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-enter" data-testid="page-dashboard">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold font-display" data-testid="text-dashboard-title">
            Good {new Date().getHours() < 12 ? "morning" : new Date().getHours() < 18 ? "afternoon" : "evening"}, {user?.username}
          </h1>
          <p className="text-muted-foreground" data-testid="text-dashboard-welcome">
            Here's what's happening with your business today.
          </p>
        </div>
        {isWhatsAppOnly && (
          <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200 dark:bg-green-900/20 dark:text-green-400 dark:border-green-800 px-3 py-1.5" data-testid="badge-whatsapp-mode">
            <SiWhatsapp className="w-4 h-4 mr-2" />
            WhatsApp Mode
          </Badge>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4" data-testid="section-quick-actions">
        {quickActions.map((action, i) => (
          <Link key={i} href={action.href}>
            <Card className="hover:shadow-lg transition-all duration-300 cursor-pointer group border-border/50 hover:border-primary/30" data-testid={`card-action-${i}`}>
              <CardContent className="p-5">
                <div className={`w-10 h-10 rounded-lg ${action.color} flex items-center justify-center mb-3 group-hover:scale-110 transition-transform`}>
                  <action.icon className="w-5 h-5 text-white" />
                </div>
                <h3 className="font-semibold text-sm">{action.title}</h3>
                <p className="text-xs text-muted-foreground mt-1">{action.desc}</p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4" data-testid="section-stats-grid">
        {statCards.map((stat, i) => (
          <Card key={i} className="hover:shadow-md transition-shadow duration-200" data-testid={`card-stat-${stat.title.toLowerCase().replace(/\s+/g, '-')}`}>
            <CardContent className="p-5">
              <div className="flex items-center justify-between mb-3">
                <div className={`w-10 h-10 rounded-lg ${stat.color} flex items-center justify-center`}>
                  <stat.icon className="w-5 h-5" />
                </div>
                <div className={`flex items-center gap-1 text-xs font-medium ${stat.trend === 'up' ? 'text-green-600' : 'text-red-600'}`}>
                  {stat.trend === 'up' ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                  {stat.change}
                </div>
              </div>
              <div className="text-2xl font-bold font-display" data-testid={`value-${stat.title.toLowerCase().replace(/\s+/g, '-')}`}>
                {stat.value}
              </div>
              <p className="text-xs text-muted-foreground mt-1">{stat.title}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {(isWhatsAppOnly || allowedChannels?.channels?.includes("whatsapp")) && (
        <Card className="border-green-200 dark:border-green-800 bg-gradient-to-r from-green-50/50 to-transparent dark:from-green-900/10" data-testid="section-whatsapp-stats">
          <CardHeader className="pb-2">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-green-500 flex items-center justify-center">
                <SiWhatsapp className="w-4 h-4 text-white" />
              </div>
              <div>
                <CardTitle className="text-base">WhatsApp Business</CardTitle>
                <CardDescription className="text-xs">Your WhatsApp marketing hub</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-3">
              {whatsappCards.map((card, i) => (
                <Link key={i} href={card.href} data-testid={`link-whatsapp-${card.title.toLowerCase()}`}>
                  <div className="flex items-center justify-between p-4 rounded-lg bg-white dark:bg-card border border-green-100 dark:border-green-900 hover:border-green-300 dark:hover:border-green-700 transition-colors cursor-pointer" data-testid={`card-whatsapp-${card.title.toLowerCase()}`}>
                    <div>
                      <div className="text-2xl font-bold text-green-600 dark:text-green-400" data-testid={`value-whatsapp-${card.title.toLowerCase()}`}>
                        {card.value}
                      </div>
                      <p className="text-xs text-muted-foreground">{card.title}</p>
                    </div>
                    <card.icon className="w-8 h-8 text-green-500/30" />
                  </div>
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        <Card className="col-span-4" data-testid="card-conversation-volume">
          <CardHeader>
            <CardTitle>Engagement Overview</CardTitle>
            <CardDescription>Messages and conversations this week</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={weeklyData}>
                  <defs>
                    <linearGradient id="colorMessages" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="name" stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
                  <Tooltip 
                    contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                  />
                  <Area type="monotone" dataKey="messages" stroke="hsl(var(--primary))" fillOpacity={1} fill="url(#colorMessages)" strokeWidth={2} />
                </AreaChart>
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
              <div className="h-[260px] flex items-center justify-center">
                <div className="text-center">
                  <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-3">
                    <MessageSquare className="h-8 w-8 text-primary/50" />
                  </div>
                  <p className="font-medium">No conversations yet</p>
                  <p className="text-sm text-muted-foreground">Start engaging with customers</p>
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
            <CardDescription>Latest customer interactions across all channels</CardDescription>
          </div>
          <Link href="/inbox" data-testid="link-view-all-inbox">
            <Button variant="outline" size="sm" data-testid="button-view-all-conversations">
              View All
              <ChevronRight className="h-4 w-4 ml-1" />
            </Button>
          </Link>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {stats?.recentConversations?.length ? (
              stats.recentConversations.map((conv) => {
                const ChannelIcon = channelIcons[conv.channel] || MessageSquare;
                return (
                  <Link key={conv.id} href={`/inbox?conversation=${conv.id}`} data-testid={`link-conversation-${conv.id}`}>
                    <div className="flex items-center p-4 rounded-xl hover:bg-secondary/50 transition-colors cursor-pointer border border-transparent hover:border-border/50" data-testid={`row-conversation-${conv.id}`}>
                      <div className="h-11 w-11 rounded-full bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center text-white text-sm font-bold shadow-sm">
                        {conv.customerName.charAt(0).toUpperCase()}
                      </div>
                      <div className="ml-4 flex-1 space-y-1">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-semibold" data-testid={`text-customer-name-${conv.id}`}>{conv.customerName}</p>
                          <Badge variant={conv.status === 'open' ? 'default' : 'secondary'} className="text-[10px] px-2" data-testid={`badge-status-${conv.id}`}>
                            {conv.status}
                          </Badge>
                        </div>
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          <ChannelIcon className="h-3.5 w-3.5" style={{ color: channelColors[conv.channel] }} />
                          <span className="capitalize">{conv.channel.replace("_", " ")}</span>
                          <span className="text-border">|</span>
                          <Clock className="h-3 w-3" />
                          <span>Just now</span>
                        </div>
                      </div>
                      <ChevronRight className="h-5 w-5 text-muted-foreground" />
                    </div>
                  </Link>
                );
              })
            ) : (
              <div className="text-center py-12">
                <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
                  <MessageSquare className="h-8 w-8 text-primary/50" />
                </div>
                <p className="font-medium">No recent conversations</p>
                <p className="text-sm text-muted-foreground mt-1">Customer conversations will appear here</p>
                <Button variant="outline" className="mt-4" asChild>
                  <Link href="/inbox">Go to Inbox</Link>
                </Button>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
