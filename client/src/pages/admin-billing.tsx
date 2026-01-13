import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DollarSign, TrendingUp, AlertCircle, FileText, CreditCard, Users } from "lucide-react";
import { format } from "date-fns";

export default function AdminBilling() {
  const { data: invoices, isLoading } = useQuery({
    queryKey: ["/api/admin/billing/invoices"],
  });

  const { data: tenants } = useQuery({
    queryKey: ["/api/admin/tenants"],
  });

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

  if (isLoading) return <div className="p-8">Loading billing data...</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Billing & Revenue</h1>
          <p className="text-muted-foreground">Platform-wide billing overview and invoice management</p>
        </div>
        <Button data-testid="button-create-invoice">
          <FileText className="w-4 h-4 mr-2" />
          Create Invoice
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Monthly Recurring Revenue</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${totalMRR.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">+12% from last month</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Subscriptions</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{tenants?.filter((t: any) => t.status === "active").length || 0}</div>
            <p className="text-xs text-muted-foreground">Paying customers</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending Invoices</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{invoices?.filter((i: any) => i.status === "sent").length || 0}</div>
            <p className="text-xs text-muted-foreground">Awaiting payment</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Overdue</CardTitle>
            <AlertCircle className="h-4 w-4 text-destructive" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-destructive">{invoices?.filter((i: any) => i.status === "overdue").length || 0}</div>
            <p className="text-xs text-muted-foreground">Requires attention</p>
          </CardContent>
        </Card>
      </div>

      <Card>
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
                  <TableRow key={invoice.id}>
                    <TableCell className="font-mono">INV-{String(invoice.id).padStart(5, "0")}</TableCell>
                    <TableCell>Tenant #{invoice.tenantId}</TableCell>
                    <TableCell className="font-medium">${Number(invoice.amount).toFixed(2)}</TableCell>
                    <TableCell>
                      <Badge className={statusColors[invoice.status] || ""} variant="secondary">
                        {invoice.status}
                      </Badge>
                    </TableCell>
                    <TableCell>{invoice.dueDate && format(new Date(invoice.dueDate), "MMM d, yyyy")}</TableCell>
                    <TableCell>
                      <Button variant="ghost" size="sm">View</Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              <CreditCard className="w-12 h-12 mx-auto opacity-20 mb-2" />
              <p>No invoices yet</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
