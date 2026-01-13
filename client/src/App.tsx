import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";

import LoginPage from "@/pages/login";
import Dashboard from "@/pages/dashboard";
import Inbox from "@/pages/inbox";
import AdminTenants from "@/pages/admin-tenants";
import Brands from "@/pages/brands";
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

      <Route path="/admin/tenants">
        <ProtectRoute>
          <LayoutShell>
            <AdminTenants />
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
