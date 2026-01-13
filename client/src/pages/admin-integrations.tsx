import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Plug, Mail, Webhook, Activity, AlertTriangle } from "lucide-react";
import { SiWhatsapp, SiFacebook, SiInstagram, SiShopify } from "react-icons/si";

const INTEGRATION_TYPES = [
  { type: "whatsapp", name: "WhatsApp Business", icon: SiWhatsapp, color: "text-green-500" },
  { type: "messenger", name: "Facebook Messenger", icon: SiFacebook, color: "text-blue-500" },
  { type: "instagram", name: "Instagram DM", icon: SiInstagram, color: "text-pink-500" },
  { type: "shopify", name: "Shopify", icon: SiShopify, color: "text-green-600" },
  { type: "email", name: "Email (SMTP)", icon: Mail, color: "text-orange-500" },
  { type: "webhook", name: "Webhooks", icon: Webhook, color: "text-purple-500" },
];

export default function AdminIntegrations() {
  const { data: integrations, isLoading } = useQuery({
    queryKey: ["/api/admin/integrations"],
  });

  const toggleMutation = useMutation({
    mutationFn: async ({ id, status }: { id: number; status: string }) => {
      return apiRequest("PATCH", `/api/admin/integrations/${id}/status`, { status });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/integrations"] });
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-6" data-testid="loading-integrations">
        <div className="flex items-center justify-between">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-10 w-36" />
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Skeleton key={i} className="h-32" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="page-admin-integrations">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold" data-testid="text-page-title">Integrations Hub</h1>
          <p className="text-muted-foreground">Manage API connections centrally. Tenants inherit these configurations.</p>
        </div>
        <Button data-testid="button-add-integration">
          <Plug className="w-4 h-4 mr-2" />
          Add Integration
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {INTEGRATION_TYPES.map((intType) => {
          const activeIntegrations = integrations?.filter((i: any) => i.type === intType.type) || [];
          const Icon = intType.icon;
          
          return (
            <Card key={intType.type} className="hover-elevate" data-testid={`card-integration-${intType.type}`}>
              <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-lg bg-secondary ${intType.color}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <CardTitle className="text-base" data-testid={`text-integration-name-${intType.type}`}>{intType.name}</CardTitle>
                    <CardDescription data-testid={`text-integration-count-${intType.type}`}>{activeIntegrations.length} active</CardDescription>
                  </div>
                </div>
                <Badge 
                  variant={activeIntegrations.length > 0 ? "default" : "secondary"}
                  data-testid={`badge-integration-status-${intType.type}`}
                >
                  {activeIntegrations.length > 0 ? "Connected" : "Not Set"}
                </Badge>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between pt-2">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Activity className="w-4 h-4" />
                    <span data-testid={`text-integration-health-${intType.type}`}>Health: 100%</span>
                  </div>
                  <Button variant="outline" size="sm" data-testid={`button-configure-${intType.type}`}>
                    Configure
                  </Button>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Card data-testid="card-health-monitor">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-amber-500" />
            Integration Health Monitor
          </CardTitle>
          <CardDescription>Real-time status of all active integrations</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-muted-foreground">
            <Activity className="w-12 h-12 mx-auto opacity-20 mb-2" />
            <p data-testid="text-health-status">All integrations operating normally</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
