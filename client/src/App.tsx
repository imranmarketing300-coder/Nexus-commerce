import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";

import LoginPage from "@/pages/login";
import Dashboard from "@/pages/dashboard";
import Inbox from "@/pages/inbox";
import AdminTenants from "@/pages/admin-tenants";
import AdminIntegrations from "@/pages/admin-integrations";
import AdminBilling from "@/pages/admin-billing";
import AdminAudit from "@/pages/admin-audit";
import AdminSecurity from "@/pages/admin-security";
import FounderDashboard from "@/pages/founder-dashboard";
import FounderAIControl from "@/pages/founder-ai-control";
import FounderSettings from "@/pages/founder-settings";
import TenantDetail from "@/pages/tenant-detail";
import Brands from "@/pages/brands";
import WhatsappTemplates from "@/pages/whatsapp-templates";
import WhatsappCampaigns from "@/pages/whatsapp-campaigns";
import ShopifyOrders from "@/pages/shopify-orders";
import FacebookCommunity from "@/pages/facebook-community";
import InstagramCommunity from "@/pages/instagram-community";
import NotFound from "@/pages/not-found";
import { ProtectRoute } from "@/components/protect-route";
import { LayoutShell } from "@/components/layout-shell";

function Router() {
  return (
    <Switch>
      <Route path="/login" component={LoginPage} />
      
      {/* Protected Routes */}
      <Route path="/">
        <ProtectRoute>
          <LayoutShell>
            <Dashboard />
          </LayoutShell>
        </ProtectRoute>
      </Route>
      
      <Route path="/inbox">
        <ProtectRoute>
          <LayoutShell>
            <Inbox />
          </LayoutShell>
        </ProtectRoute>
      </Route>

      <Route path="/brands">
        <ProtectRoute>
          <LayoutShell>
            <Brands />
          </LayoutShell>
        </ProtectRoute>
      </Route>

      {/* WhatsApp Routes (Tenant) */}
      <Route path="/whatsapp/templates">
        <ProtectRoute>
          <LayoutShell>
            <WhatsappTemplates />
          </LayoutShell>
        </ProtectRoute>
      </Route>

      <Route path="/whatsapp/campaigns">
        <ProtectRoute>
          <LayoutShell>
            <WhatsappCampaigns />
          </LayoutShell>
        </ProtectRoute>
      </Route>

      {/* Shopify Routes (Tenant) */}
      <Route path="/shopify/orders">
        <ProtectRoute>
          <LayoutShell>
            <ShopifyOrders />
          </LayoutShell>
        </ProtectRoute>
      </Route>

      {/* Facebook Routes (Tenant) */}
      <Route path="/facebook/community">
        <ProtectRoute>
          <LayoutShell>
            <FacebookCommunity />
          </LayoutShell>
        </ProtectRoute>
      </Route>

      {/* Instagram Routes (Tenant) */}
      <Route path="/instagram/community">
        <ProtectRoute>
          <LayoutShell>
            <InstagramCommunity />
          </LayoutShell>
        </ProtectRoute>
      </Route>

      {/* Founder Control Plane */}
      <Route path="/founder">
        <ProtectRoute>
          <LayoutShell>
            <FounderDashboard />
          </LayoutShell>
        </ProtectRoute>
      </Route>

      <Route path="/founder/dashboard">
        <ProtectRoute>
          <LayoutShell>
            <FounderDashboard />
          </LayoutShell>
        </ProtectRoute>
      </Route>

      <Route path="/founder/tenants">
        <ProtectRoute>
          <LayoutShell>
            <AdminTenants />
          </LayoutShell>
        </ProtectRoute>
      </Route>

      <Route path="/founder/tenants/:id">
        <ProtectRoute>
          <LayoutShell>
            <TenantDetail />
          </LayoutShell>
        </ProtectRoute>
      </Route>

      <Route path="/founder/ai-control">
        <ProtectRoute>
          <LayoutShell>
            <FounderAIControl />
          </LayoutShell>
        </ProtectRoute>
      </Route>

      <Route path="/founder/integrations">
        <ProtectRoute>
          <LayoutShell>
            <AdminIntegrations />
          </LayoutShell>
        </ProtectRoute>
      </Route>

      <Route path="/founder/billing">
        <ProtectRoute>
          <LayoutShell>
            <AdminBilling />
          </LayoutShell>
        </ProtectRoute>
      </Route>

      <Route path="/founder/logs">
        <ProtectRoute>
          <LayoutShell>
            <AdminAudit />
          </LayoutShell>
        </ProtectRoute>
      </Route>

      <Route path="/founder/security">
        <ProtectRoute>
          <LayoutShell>
            <AdminSecurity />
          </LayoutShell>
        </ProtectRoute>
      </Route>

      <Route path="/founder/settings">
        <ProtectRoute>
          <LayoutShell>
            <FounderSettings />
          </LayoutShell>
        </ProtectRoute>
      </Route>

      {/* Legacy admin routes - redirect to founder */}
      <Route path="/admin/tenants">
        <ProtectRoute>
          <LayoutShell>
            <AdminTenants />
          </LayoutShell>
        </ProtectRoute>
      </Route>

      <Route path="/admin/tenants/:id">
        <ProtectRoute>
          <LayoutShell>
            <TenantDetail />
          </LayoutShell>
        </ProtectRoute>
      </Route>

      <Route path="/admin/integrations">
        <ProtectRoute>
          <LayoutShell>
            <AdminIntegrations />
          </LayoutShell>
        </ProtectRoute>
      </Route>

      <Route path="/admin/billing">
        <ProtectRoute>
          <LayoutShell>
            <AdminBilling />
          </LayoutShell>
        </ProtectRoute>
      </Route>

      <Route path="/admin/audit">
        <ProtectRoute>
          <LayoutShell>
            <AdminAudit />
          </LayoutShell>
        </ProtectRoute>
      </Route>

      <Route path="/admin/security">
        <ProtectRoute>
          <LayoutShell>
            <AdminSecurity />
          </LayoutShell>
        </ProtectRoute>
      </Route>

      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
