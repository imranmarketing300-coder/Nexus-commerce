import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { useUser, useLogout } from "@/hooks/use-auth";
import { 
  LayoutDashboard, 
  MessageSquare, 
  Users, 
  Settings, 
  LogOut, 
  Building2, 
  Store,
  Share2,
  Receipt,
  History,
  ShieldCheck,
  Cpu,
  Gauge,
  FileText,
  Megaphone,
  ShoppingBag,
  BarChart3,
  Truck
} from "lucide-react";
import { SiWhatsapp, SiFacebook, SiInstagram, SiShopify } from "react-icons/si";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface SidebarProps {
  currentPath: string;
  role?: string;
  allowedChannels?: string[];
}

function Sidebar({ currentPath, role, allowedChannels = [] }: SidebarProps) {
  const isFounder = role === "FOUNDER_SUPER_ADMIN";
  const { mutate: logout } = useLogout();

  const hasChannel = (channel: string) => allowedChannels.includes(channel);
  const isWhatsappOnly = allowedChannels.length === 1 && allowedChannels[0] === "whatsapp";

  const tenantNavItems = [
    { label: "Overview", icon: LayoutDashboard, href: "/" },
    { label: "Inbox", icon: MessageSquare, href: "/inbox" },
    { label: "Analytics", icon: BarChart3, href: "/analytics" },
    { label: "Brands", icon: Store, href: "/brands" },
  ];

  const whatsappNavItems = [
    { label: "Templates", icon: FileText, href: "/whatsapp/templates" },
    { label: "Campaigns", icon: Megaphone, href: "/whatsapp/campaigns" },
  ];

  const facebookNavItems = [
    { label: "Community", icon: Users, href: "/facebook/community" },
    { label: "Messenger Inbox", icon: MessageSquare, href: "/facebook/inbox" },
  ];

  const instagramNavItems = [
    { label: "Community", icon: Users, href: "/instagram/community" },
    { label: "DM Inbox", icon: MessageSquare, href: "/instagram/inbox" },
  ];

  const shopifyNavItems = [
    { label: "Orders", icon: ShoppingBag, href: "/shopify/orders" },
    { label: "Integration", icon: Share2, href: "/shopify/integration" },
  ];

  const founderNavItems = [
    { label: "Platform Dashboard", icon: Gauge, href: "/founder" },
    { label: "Tenants", icon: Building2, href: "/founder/tenants" },
    { label: "AI Control", icon: Cpu, href: "/founder/ai-control" },
    { label: "Integrations", icon: Share2, href: "/founder/integrations" },
    { label: "Billing", icon: Receipt, href: "/founder/billing" },
    { label: "Audit Logs", icon: History, href: "/founder/logs" },
    { label: "Security", icon: ShieldCheck, href: "/founder/security" },
    { label: "Settings", icon: Settings, href: "/founder/settings" },
  ];

  const navItems = isFounder ? founderNavItems : tenantNavItems;

  return (
    <div className="w-64 h-full bg-card border-r border-border flex flex-col">
      <div className="p-6 border-b border-border/50">
        <h1 className="text-xl font-bold font-display tracking-tight text-primary">
          Nexus<span className="text-foreground">Commerce</span>
        </h1>
        {isFounder && (
          <span className="text-xs text-muted-foreground mt-1 block">Founder Control Plane</span>
        )}
      </div>

      <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
        {navItems.map((item) => (
          <Link key={item.href} href={item.href}>
            <div
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 cursor-pointer",
                currentPath === item.href
                  ? "bg-primary text-primary-foreground shadow-md shadow-primary/25"
                  : "text-muted-foreground hover:bg-secondary hover:text-foreground"
              )}
              data-testid={`nav-${item.label.toLowerCase().replace(/\s+/g, '-')}`}
            >
              <item.icon className="w-4 h-4" />
              {item.label}
            </div>
          </Link>
        ))}

        {!isFounder && (
          <>
            {/* WhatsApp-Only Mode Banner */}
            {isWhatsappOnly && (
              <div className="mx-3 mt-4 p-2 bg-green-500/10 border border-green-500/30 rounded-lg text-xs text-green-600 dark:text-green-400" data-testid="banner-whatsapp-only">
                <div className="flex items-center gap-2">
                  <SiWhatsapp className="w-3 h-3" />
                  WhatsApp-Only Mode
                </div>
              </div>
            )}

            {/* WhatsApp Channel */}
            {hasChannel("whatsapp") && (
              <>
                <div className="px-3 py-2 mt-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-2" data-testid="nav-section-whatsapp">
                  <SiWhatsapp className="w-3 h-3 text-green-500" />
                  WhatsApp
                </div>
                {whatsappNavItems.map((item) => (
                  <Link key={item.href} href={item.href}>
                    <div
                      className={cn(
                        "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 cursor-pointer",
                        currentPath === item.href
                          ? "bg-green-600 text-white shadow-md shadow-green-600/25"
                          : "text-muted-foreground hover:bg-green-50 hover:text-green-700 dark:hover:bg-green-900/20 dark:hover:text-green-400"
                      )}
                      data-testid={`nav-whatsapp-${item.label.toLowerCase()}`}
                    >
                      <item.icon className="w-4 h-4" />
                      {item.label}
                    </div>
                  </Link>
                ))}
              </>
            )}

            {/* Facebook Channel */}
            {hasChannel("facebook") && (
              <>
                <div className="px-3 py-2 mt-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-2" data-testid="nav-section-facebook">
                  <SiFacebook className="w-3 h-3 text-blue-500" />
                  Facebook
                </div>
                {facebookNavItems.map((item) => (
                  <Link key={item.href} href={item.href}>
                    <div
                      className={cn(
                        "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 cursor-pointer",
                        currentPath === item.href
                          ? "bg-blue-600 text-white shadow-md shadow-blue-600/25"
                          : "text-muted-foreground hover:bg-blue-50 hover:text-blue-700 dark:hover:bg-blue-900/20 dark:hover:text-blue-400"
                      )}
                      data-testid={`nav-facebook-${item.label.toLowerCase().replace(/\s+/g, '-')}`}
                    >
                      <item.icon className="w-4 h-4" />
                      {item.label}
                    </div>
                  </Link>
                ))}
              </>
            )}

            {/* Instagram Channel */}
            {hasChannel("instagram") && (
              <>
                <div className="px-3 py-2 mt-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-2" data-testid="nav-section-instagram">
                  <SiInstagram className="w-3 h-3 text-pink-500" />
                  Instagram
                </div>
                {instagramNavItems.map((item) => (
                  <Link key={item.href} href={item.href}>
                    <div
                      className={cn(
                        "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 cursor-pointer",
                        currentPath === item.href
                          ? "bg-pink-600 text-white shadow-md shadow-pink-600/25"
                          : "text-muted-foreground hover:bg-pink-50 hover:text-pink-700 dark:hover:bg-pink-900/20 dark:hover:text-pink-400"
                      )}
                      data-testid={`nav-instagram-${item.label.toLowerCase().replace(/\s+/g, '-')}`}
                    >
                      <item.icon className="w-4 h-4" />
                      {item.label}
                    </div>
                  </Link>
                ))}
              </>
            )}

            {/* Shopify Channel */}
            {hasChannel("shopify") && (
              <>
                <div className="px-3 py-2 mt-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-2" data-testid="nav-section-shopify">
                  <SiShopify className="w-3 h-3 text-green-600" />
                  Shopify
                </div>
                {shopifyNavItems.map((item) => (
                  <Link key={item.href} href={item.href}>
                    <div
                      className={cn(
                        "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 cursor-pointer",
                        currentPath === item.href
                          ? "bg-green-700 text-white shadow-md shadow-green-700/25"
                          : "text-muted-foreground hover:bg-green-50 hover:text-green-700 dark:hover:bg-green-900/20 dark:hover:text-green-400"
                      )}
                      data-testid={`nav-shopify-${item.label.toLowerCase()}`}
                    >
                      <item.icon className="w-4 h-4" />
                      {item.label}
                    </div>
                  </Link>
                ))}
              </>
            )}
          </>
        )}
      </nav>

      <div className="p-4 border-t border-border/50 space-y-1">
        {!isFounder && (
          <>
            <div className="px-3 py-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
              System
            </div>
            <Link href="/courier-accounts">
              <div className={cn(
                "flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium cursor-pointer",
                currentPath === "/courier-accounts" 
                  ? "bg-secondary text-foreground" 
                  : "text-muted-foreground hover:bg-secondary/50 hover:text-foreground"
              )} data-testid="nav-courier-accounts">
                <Truck className="w-4 h-4" />
                Courier Accounts
              </div>
            </Link>
            <Link href="/settings">
              <div className={cn(
                "flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium cursor-pointer",
                currentPath === "/settings" 
                  ? "bg-secondary text-foreground" 
                  : "text-muted-foreground hover:bg-secondary/50 hover:text-foreground"
              )}>
                <Settings className="w-4 h-4" />
                Settings
              </div>
            </Link>
          </>
        )}
        <button
          onClick={() => logout()}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-destructive hover:bg-destructive/10 transition-colors"
          data-testid="button-logout"
        >
          <LogOut className="w-4 h-4" />
          Log Out
        </button>
      </div>
    </div>
  );
}

export function LayoutShell({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  const { data: user } = useUser();
  
  // Fetch allowed channels for tenant users - refetch on focus to get latest permissions
  const { data: channelData } = useQuery<{ channels: string[] }>({
    queryKey: ["/api/channels/allowed"],
    enabled: !!user && user.role !== "FOUNDER_SUPER_ADMIN",
    staleTime: 0,
    refetchOnWindowFocus: true,
    refetchOnMount: true,
  });

  if (!user) return null;

  const allowedChannels = channelData?.channels || [];

  return (
    <div className="flex h-screen w-full bg-background overflow-hidden">
      <Sidebar currentPath={location} role={user.role} allowedChannels={allowedChannels} />
      <main className="flex-1 h-full overflow-y-auto relative">
        <div className="sticky top-0 z-10 bg-background/80 backdrop-blur-md border-b border-border px-8 py-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold font-display capitalize">
            {location === "/" ? "Dashboard" : location.split("/")[1].replace(/-/g, " ")}
          </h2>
          <div className="flex items-center gap-4">
            <div className="flex flex-col items-end">
              <span className="text-sm font-medium text-foreground">{user.username}</span>
              <span className="text-xs text-muted-foreground capitalize">{user.role.replace(/_/g, " ")}</span>
            </div>
            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-primary to-primary/50" />
          </div>
        </div>
        <div className="p-8 pb-20 max-w-7xl mx-auto">
          {children}
        </div>
      </main>
    </div>
  );
}
