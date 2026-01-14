import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { SiShopify } from "react-icons/si";
import { CheckCircle, XCircle, Loader2, ExternalLink, Trash2, RefreshCw } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface ShopifyIntegration {
  id: number;
  type: string;
  tenantId: number;
  config: {
    shopDomain?: string;
    accessToken?: string;
    apiKey?: string;
    apiSecret?: string;
  };
  status: string;
  healthScore: number | null;
  lastError: string | null;
  createdAt: string;
}

export default function ShopifyIntegration() {
  const { toast } = useToast();
  const [showConnectDialog, setShowConnectDialog] = useState(false);
  const [showDisconnectDialog, setShowDisconnectDialog] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message?: string; shop?: any } | null>(null);
  const [formData, setFormData] = useState({
    shopDomain: "",
    accessToken: "",
    apiKey: "",
    apiSecret: "",
  });

  const { data: integration, isLoading } = useQuery<ShopifyIntegration | null>({
    queryKey: ["/api/integrations/shopify"],
  });

  const connectMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      const res = await apiRequest("POST", "/api/integrations/shopify", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/integrations/shopify"] });
      setShowConnectDialog(false);
      setFormData({ shopDomain: "", accessToken: "", apiKey: "", apiSecret: "" });
      toast({
        title: "Shopify Connected",
        description: "Your Shopify store has been successfully connected.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Connection Failed",
        description: error.message || "Failed to connect Shopify store.",
        variant: "destructive",
      });
    },
  });

  const disconnectMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("DELETE", "/api/integrations/shopify");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/integrations/shopify"] });
      setShowDisconnectDialog(false);
      toast({
        title: "Shopify Disconnected",
        description: "Your Shopify store has been disconnected.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Disconnection Failed",
        description: error.message || "Failed to disconnect Shopify store.",
        variant: "destructive",
      });
    },
  });

  const testMutation = useMutation({
    mutationFn: async (data: { shopDomain: string; accessToken: string }) => {
      const res = await apiRequest("POST", "/api/integrations/shopify/test", data);
      return res.json();
    },
    onSuccess: (data: { success: boolean; message?: string; shop?: any }) => {
      setTestResult(data);
    },
    onError: (error: any) => {
      setTestResult({ success: false, message: error.message });
    },
  });

  const handleConnect = () => {
    if (!formData.shopDomain || !formData.accessToken) {
      toast({
        title: "Missing Fields",
        description: "Shop domain and access token are required.",
        variant: "destructive",
      });
      return;
    }
    connectMutation.mutate(formData);
  };

  const handleTest = () => {
    if (!formData.shopDomain || !formData.accessToken) {
      toast({
        title: "Missing Fields",
        description: "Shop domain and access token are required to test.",
        variant: "destructive",
      });
      return;
    }
    setTestResult(null);
    testMutation.mutate({
      shopDomain: formData.shopDomain,
      accessToken: formData.accessToken,
    });
  };

  const openConnectDialog = () => {
    if (integration) {
      setFormData({
        shopDomain: integration.config.shopDomain || "",
        accessToken: integration.config.accessToken || "",
        apiKey: integration.config.apiKey || "",
        apiSecret: integration.config.apiSecret || "",
      });
    } else {
      setFormData({ shopDomain: "", accessToken: "", apiKey: "", apiSecret: "" });
    }
    setTestResult(null);
    setShowConnectDialog(true);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold font-display">Shopify Integration</h1>
        <p className="text-muted-foreground mt-1">
          Connect your Shopify store to sync orders, products, and customer data.
        </p>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-lg bg-[#96bf48]/10 flex items-center justify-center">
                <SiShopify className="w-6 h-6 text-[#96bf48]" />
              </div>
              <div>
                <CardTitle className="text-lg">Shopify</CardTitle>
                <CardDescription>E-commerce platform integration</CardDescription>
              </div>
            </div>
            {integration ? (
              <Badge variant="default" className="bg-green-500/10 text-green-600 border-green-500/20">
                <CheckCircle className="w-3 h-3 mr-1" />
                Connected
              </Badge>
            ) : (
              <Badge variant="secondary">
                <XCircle className="w-3 h-3 mr-1" />
                Not Connected
              </Badge>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {integration ? (
            <>
              <div className="p-4 rounded-lg bg-muted/50 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Store Domain</span>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium">{integration.config.shopDomain}</span>
                    <a
                      href={`https://${integration.config.shopDomain}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary hover:text-primary/80"
                      data-testid="link-shopify-store"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Status</span>
                  <span className="text-sm font-medium capitalize">{integration.status}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Connected Since</span>
                  <span className="text-sm font-medium">
                    {new Date(integration.createdAt).toLocaleDateString()}
                  </span>
                </div>
              </div>

              <div className="flex gap-3">
                <Button
                  variant="outline"
                  onClick={openConnectDialog}
                  data-testid="button-update-shopify"
                >
                  <RefreshCw className="w-4 h-4 mr-2" />
                  Update Credentials
                </Button>
                <Button
                  variant="destructive"
                  onClick={() => setShowDisconnectDialog(true)}
                  data-testid="button-disconnect-shopify"
                >
                  <Trash2 className="w-4 h-4 mr-2" />
                  Disconnect
                </Button>
              </div>
            </>
          ) : (
            <>
              <p className="text-sm text-muted-foreground">
                Connect your Shopify store to enable order syncing, product catalog import,
                and customer communication through the platform.
              </p>
              <div className="space-y-2 text-sm">
                <h4 className="font-medium">What you'll need:</h4>
                <ul className="list-disc list-inside text-muted-foreground space-y-1">
                  <li>Your Shopify store domain (e.g., mystore.myshopify.com)</li>
                  <li>Admin API access token from your Shopify Partners or custom app</li>
                  <li>API key and secret (optional, for enhanced features)</li>
                </ul>
              </div>
              <Button onClick={openConnectDialog} data-testid="button-connect-shopify">
                <SiShopify className="w-4 h-4 mr-2" />
                Connect Shopify Store
              </Button>
            </>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">How to get your Shopify API credentials</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground space-y-3">
          <ol className="list-decimal list-inside space-y-2">
            <li>Go to your Shopify Admin panel</li>
            <li>Navigate to Settings &rarr; Apps and sales channels</li>
            <li>Click "Develop apps" and create a new custom app</li>
            <li>Configure the required API scopes (read_orders, read_products, read_customers)</li>
            <li>Install the app and copy the Admin API access token</li>
          </ol>
          <a
            href="https://shopify.dev/docs/apps/auth/admin-app-access-tokens"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-primary hover:underline"
            data-testid="link-shopify-docs"
          >
            View Shopify documentation
            <ExternalLink className="w-3 h-3" />
          </a>
        </CardContent>
      </Card>

      <Dialog open={showConnectDialog} onOpenChange={setShowConnectDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{integration ? "Update Shopify Credentials" : "Connect Shopify Store"}</DialogTitle>
            <DialogDescription>
              Enter your Shopify store credentials to connect.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="shopDomain">Store Domain *</Label>
              <Input
                id="shopDomain"
                placeholder="mystore.myshopify.com"
                value={formData.shopDomain}
                onChange={(e) => setFormData({ ...formData, shopDomain: e.target.value })}
                data-testid="input-shop-domain"
              />
              <p className="text-xs text-muted-foreground">
                Your Shopify store URL without https://
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="accessToken">Admin API Access Token *</Label>
              <Input
                id="accessToken"
                type="password"
                placeholder="shpat_xxxxxxxxxxxxx"
                value={formData.accessToken}
                onChange={(e) => setFormData({ ...formData, accessToken: e.target.value })}
                data-testid="input-access-token"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="apiKey">API Key (Optional)</Label>
              <Input
                id="apiKey"
                placeholder="API key from your app"
                value={formData.apiKey}
                onChange={(e) => setFormData({ ...formData, apiKey: e.target.value })}
                data-testid="input-api-key"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="apiSecret">API Secret (Optional)</Label>
              <Input
                id="apiSecret"
                type="password"
                placeholder="API secret from your app"
                value={formData.apiSecret}
                onChange={(e) => setFormData({ ...formData, apiSecret: e.target.value })}
                data-testid="input-api-secret"
              />
            </div>

            {testResult && (
              <div
                className={`p-3 rounded-lg text-sm ${
                  testResult.success
                    ? "bg-green-500/10 text-green-600 border border-green-500/20"
                    : "bg-red-500/10 text-red-600 border border-red-500/20"
                }`}
              >
                {testResult.success ? (
                  <div className="flex items-center gap-2">
                    <CheckCircle className="w-4 h-4" />
                    <span>Connection successful! Store: {testResult.shop?.name}</span>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <XCircle className="w-4 h-4" />
                    <span>{testResult.message || "Connection failed"}</span>
                  </div>
                )}
              </div>
            )}
          </div>
          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={handleTest}
              disabled={testMutation.isPending}
              data-testid="button-test-connection"
            >
              {testMutation.isPending ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <RefreshCw className="w-4 h-4 mr-2" />
              )}
              Test Connection
            </Button>
            <Button
              onClick={handleConnect}
              disabled={connectMutation.isPending}
              data-testid="button-save-shopify"
            >
              {connectMutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              {integration ? "Update" : "Connect"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={showDisconnectDialog} onOpenChange={setShowDisconnectDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Disconnect Shopify?</AlertDialogTitle>
            <AlertDialogDescription>
              This will disconnect your Shopify store from the platform. You can reconnect at any time
              with new credentials.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-disconnect">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => disconnectMutation.mutate()}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              data-testid="button-confirm-disconnect"
            >
              {disconnectMutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Disconnect
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
