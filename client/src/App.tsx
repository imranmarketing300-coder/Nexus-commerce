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
import FacebookInbox from "@/pages/facebook-inbox";
import InstagramCommunity from "@/pages/instagram-community";
import InstagramInbox from "@/pages/instagram-inbox";
import SettingsPage from "@/pages/settings";
import Analytics from "@/pages/analytics";
import AnalyticsReports from "@/pages/analytics-reports";
import CourierAccounts from "@/pages/courier-accounts";
import ShopifyIntegration from "@/pages/shopify-integration";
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

      {/* Analytics Routes (Tenant) */}
      <Route path="/analytics">
        <ProtectRoute>
          <LayoutShell>
            <Analytics />
          </LayoutShell>
        </ProtectRoute>
      </Route>

      <Route path="/analytics/reports">
        <ProtectRoute>
          <LayoutShell>
            <AnalyticsReports />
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

      <Route path="/shopify/integration">
        <ProtectRoute>
          <LayoutShell>
            <ShopifyIntegration />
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

      <Route path="/facebook/inbox">
        <ProtectRoute>
          <LayoutShell>
            <FacebookInbox />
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

      <Route path="/instagram/inbox">
        <ProtectRoute>
          <LayoutShell>
            <InstagramInbox />
          </LayoutShell>
        </ProtectRoute>
      </Route>

      {/* Settings (Tenant Users) */}
      <Route path="/settings">
        <ProtectRoute>
          <LayoutShell>
            <SettingsPage />
          </LayoutShell>
        </ProtectRoute>
      </Route>

      {/* Courier Accounts (Tenant) */}
      <Route path="/courier-accounts">
        <ProtectRoute>
          <LayoutShell>
            <CourierAccounts />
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

      {/* Tenant Admin Legacy Routes (Redirected) */}
      <Route path="/admin/tenants" component={() => { window.location.href = "/founder/tenants"; return null; }} />
      <Route path="/admin/integrations" component={() => { window.location.href = "/founder/integrations"; return null; }} />
      <Route path="/admin/billing" component={() => { window.location.href = "/founder/billing"; return null; }} />
      <Route path="/admin/audit" component={() => { window.location.href = "/founder/logs"; return null; }} />
      <Route path="/admin/security" component={() => { window.location.href = "/founder/security"; return null; }} />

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
