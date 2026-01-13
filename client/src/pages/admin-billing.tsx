import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DollarSign, AlertCircle, FileText, CreditCard, Users } from "lucide-react";
import { format } from "date-fns";

export default function AdminBilling() {
  const { data: invoices, isLoading: invoicesLoading } = useQuery({
    queryKey: ["/api/admin/billing/invoices"],
  });

  const { data: tenants, isLoading: tenantsLoading } = useQuery({
    queryKey: ["/api/admin/tenants"],
  });

  const isLoading = invoicesLoading || tenantsLoading;

  const totalMRR = tenants?.reduce((acc: number, t: any) => {
    const planPrices: Record<string, number> = { free: 0, pro: 99, enterprise: 299 };
    return acc + (planPrices[t.plan] || 0);
  }, 0) || 0;

  const statusColors: Record<string, string> = {
    paid: "bg-green-500/10 text-green-600",
    sent: "bg-blue-500/10 text-blue-600",
    overdue: "bg-red-500/10 text-red-600",
    draft: "bg-gray-500/10 text-gray-600",
  };

  if (isLoading) {
    return (
      <div className="space-y-6" data-testid="loading-billing">
        <div className="flex items-center justify-between">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-10 w-36" />
        </div>
        <div className="grid gap-4 md:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
        <Skeleton className="h-64" />
      </div>
    );
  }

  const activeSubscriptions = tenants?.filter((t: any) => t.status === "active").length || 0;
  const pendingInvoices = invoices?.filter((i: any) => i.status === "sent").length || 0;
  const overdueInvoices = invoices?.filter((i: any) => i.status === "overdue").length || 0;

  return (
    <div className="space-y-6" data-testid="page-admin-billing">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold" data-testid="text-page-title">Billing & Revenue</h1>
          <p className="text-muted-foreground">Platform-wide billing overview and invoice management</p>
        </div>
        <Button data-testid="button-create-invoice">
          <FileText className="w-4 h-4 mr-2" />
          Create Invoice
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card data-testid="card-mrr">
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Monthly Recurring Revenue</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-mrr-value">${totalMRR.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">+12% from last month</p>
          </CardContent>
        </Card>

        <Card data-testid="card-subscriptions">
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Subscriptions</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-subscriptions-count">{activeSubscriptions}</div>
            <p className="text-xs text-muted-foreground">Paying customers</p>
          </CardContent>
        </Card>

        <Card data-testid="card-pending">
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending Invoices</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-pending-count">{pendingInvoices}</div>
            <p className="text-xs text-muted-foreground">Awaiting payment</p>
          </CardContent>
        </Card>

        <Card data-testid="card-overdue">
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Overdue</CardTitle>
            <AlertCircle className="h-4 w-4 text-destructive" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-destructive" data-testid="text-overdue-count">{overdueInvoices}</div>
            <p className="text-xs text-muted-foreground">Requires attention</p>
          </CardContent>
        </Card>
      </div>

      <Card data-testid="card-invoices-table">
        <CardHeader>
          <CardTitle>Recent Invoices</CardTitle>
          <CardDescription>All invoices across all tenants</CardDescription>
        </CardHeader>
        <CardContent>
          {invoices && invoices.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Invoice ID</TableHead>
                  <TableHead>Tenant</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Due Date</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {invoices.map((invoice: any) => (
                  <TableRow key={invoice.id} data-testid={`row-invoice-${invoice.id}`}>
                    <TableCell className="font-mono" data-testid={`text-invoice-id-${invoice.id}`}>
                      INV-{String(invoice.id).padStart(5, "0")}
                    </TableCell>
                    <TableCell data-testid={`text-invoice-tenant-${invoice.id}`}>Tenant #{invoice.tenantId}</TableCell>
                    <TableCell className="font-medium" data-testid={`text-invoice-amount-${invoice.id}`}>
                      ${Number(invoice.amount).toFixed(2)}
                    </TableCell>
                    <TableCell>
                      <Badge 
                        className={statusColors[invoice.status] || ""} 
                        variant="secondary"
                        data-testid={`badge-invoice-status-${invoice.id}`}
                      >
                        {invoice.status}
                      </Badge>
                    </TableCell>
                    <TableCell data-testid={`text-invoice-due-${invoice.id}`}>
                      {invoice.dueDate && format(new Date(invoice.dueDate), "MMM d, yyyy")}
                    </TableCell>
                    <TableCell>
                      <Button variant="ghost" size="sm" data-testid={`button-view-invoice-${invoice.id}`}>
                        View
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              <CreditCard className="w-12 h-12 mx-auto opacity-20 mb-2" />
              <p data-testid="text-no-invoices">No invoices yet</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
