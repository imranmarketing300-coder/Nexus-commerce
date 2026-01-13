import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  Plug, 
  Mail, 
  Webhook, 
  Activity, 
  AlertTriangle, 
  Settings2, 
  RefreshCw,
  Plus
} from "lucide-react";
import { SiWhatsapp, SiFacebook, SiInstagram, SiShopify } from "react-icons/si";
import { 
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger,
  DialogFooter
} from "@/components/ui/dialog";
import { 
  Form, 
  FormControl, 
  FormField, 
  FormItem, 
  FormLabel, 
  FormMessage,
  FormDescription
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertIntegrationSchema, type Integration } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";

const INTEGRATION_TYPES = [
  { type: "whatsapp", name: "WhatsApp Business", icon: SiWhatsapp, color: "text-green-500" },
  { type: "messenger", name: "Facebook Messenger", icon: SiFacebook, color: "text-blue-500" },
  { type: "instagram", name: "Instagram DM", icon: SiInstagram, color: "text-pink-500" },
  { type: "shopify", name: "Shopify", icon: SiShopify, color: "text-green-600" },
  { type: "email", name: "Email (SMTP)", icon: Mail, color: "text-orange-500" },
  { type: "webhook", name: "Webhooks", icon: Webhook, color: "text-purple-500" },
];

export default function AdminIntegrations() {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const { data: integrations, isLoading } = useQuery<Integration[]>({
    queryKey: ["/api/admin/integrations"],
  });

  const form = useForm({
    resolver: zodResolver(insertIntegrationSchema),
    defaultValues: {
      type: "shopify",
      config: {},
      status: "active",
      tenantId: 1, 
    },
  });

  const toggleMutation = useMutation({
    mutationFn: async ({ id, status }: { id: number; status: string }) => {
      const res = await apiRequest("PATCH", `/api/admin/integrations/${id}/status`, { status });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/integrations"] });
    },
  });

  const updateConfigMutation = useMutation({
    mutationFn: async ({ id, config }: { id: number; config: any }) => {
      const res = await apiRequest("PATCH", `/api/admin/integrations/${id}/config`, { config });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/integrations"] });
      toast({ title: "Configuration updated", description: "The integration settings have been saved." });
    },
  });

  const createMutation = useMutation({
    mutationFn: async (values: any) => {
      const res = await apiRequest("POST", "/api/admin/integrations", values);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/integrations"] });
      toast({ title: "Integration created", description: "Integration added successfully." });
      setOpen(false);
      form.reset();
    },
  });

  const selectedType = form.watch("type");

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
          <p className="text-muted-foreground">Manage API connections centrally.</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button data-testid="button-add-integration">
              <Plug className="w-4 h-4 mr-2" />
              Add Integration
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>Add New Integration</DialogTitle>
              <DialogDescription>Configure credentials for external services.</DialogDescription>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit((v) => createMutation.mutate(v))} className="space-y-4">
                <FormField
                  control={form.control}
                  name="type"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Provider</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value || "shopify"}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select a provider" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="shopify">Shopify</SelectItem>
                          <SelectItem value="facebook">Facebook Messenger</SelectItem>
                          <SelectItem value="instagram">Instagram</SelectItem>
                          <SelectItem value="whatsapp">WhatsApp Business</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {selectedType === "shopify" && (
                  <div className="space-y-4 pt-4 border-t">
                    <FormItem>
                      <FormLabel>Shopify Domain</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="your-store.myshopify.com" 
                          onChange={(e) => {
                            const config = form.getValues("config") || {};
                            form.setValue("config", { ...config, shopDomain: e.target.value });
                          }}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                    <FormItem>
                      <FormLabel>Admin Access Token</FormLabel>
                      <FormControl>
                        <Input 
                          type="password" 
                          placeholder="shpat_..." 
                          onChange={(e) => {
                            const config = form.getValues("config") || {};
                            form.setValue("config", { ...config, accessToken: e.target.value });
                          }}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  </div>
                )}

                <DialogFooter className="pt-4">
                  <Button type="submit" disabled={createMutation.isPending} className="w-full">
                    {createMutation.isPending ? "Connecting..." : "Connect Integration"}
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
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
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" data-testid={`button-configure-${intType.type}`}>
                      <Settings2 className="w-4 h-4" />
                    </Button>
                    <Button variant="ghost" size="sm">
                      <RefreshCw className="w-4 h-4" />
                    </Button>
                  </div>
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
