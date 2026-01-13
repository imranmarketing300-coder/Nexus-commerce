import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DollarSign, AlertCircle, FileText, CreditCard, Users, Send } from "lucide-react";
import { format } from "date-fns";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { useState } from "react";

export default function AdminBilling() {
  const { toast } = useToast();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newInvoice, setNewInvoice] = useState({
    tenantId: "",
    amount: "",
    dueDate: format(new Date(), "yyyy-MM-dd"),
    billingCycle: "monthly",
  });

  const { data: invoices, isLoading: invoicesLoading } = useQuery<any[]>({
    queryKey: ["/api/admin/billing/invoices"],
  });

  const { data: tenants, isLoading: tenantsLoading } = useQuery<any[]>({
    queryKey: ["/api/admin/tenants"],
  });

  const createInvoiceMutation = useMutation({
    mutationFn: async (data: typeof newInvoice) => {
      return apiRequest("POST", "/api/admin/billing/invoices", {
        tenantId: Number(data.tenantId),
        amount: data.amount,
        dueDate: new Date(data.dueDate).toISOString(),
        billingCycle: data.billingCycle,
        status: "draft",
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/billing/invoices"] });
      setIsCreateOpen(false);
      setNewInvoice({ tenantId: "", amount: "", dueDate: format(new Date(), "yyyy-MM-dd"), billingCycle: "monthly" });
      toast({ title: "Success", description: "Invoice created successfully" });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const updateStatusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: number; status: string }) => {
      return apiRequest("PATCH", `/api/admin/billing/invoices/${id}/status`, { status });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/billing/invoices"] });
      toast({ title: "Updated", description: "Invoice status updated" });
    },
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
        
        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          <DialogTrigger asChild>
            <Button data-testid="button-create-invoice">
              <FileText className="w-4 h-4 mr-2" />
              Create Invoice
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Generate New Invoice</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Tenant</label>
                <Select 
                  value={newInvoice.tenantId} 
                  onValueChange={(v) => setNewInvoice(prev => ({ ...prev, tenantId: v }))}
                >
                  <SelectTrigger data-testid="select-invoice-tenant">
                    <SelectValue placeholder="Select tenant" />
                  </SelectTrigger>
                  <SelectContent>
                    {tenants?.map(t => (
                      <SelectItem key={t.id} value={String(t.id)}>{t.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Amount ($)</label>
                <Input 
                  type="number" 
                  value={newInvoice.amount}
                  onChange={(e) => setNewInvoice(prev => ({ ...prev, amount: e.target.value }))}
                  placeholder="299.00"
                  data-testid="input-invoice-amount"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Due Date</label>
                <Input 
                  type="date" 
                  value={newInvoice.dueDate}
                  onChange={(e) => setNewInvoice(prev => ({ ...prev, dueDate: e.target.value }))}
                  data-testid="input-invoice-due-date"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Billing Cycle</label>
                <Select 
                  value={newInvoice.billingCycle} 
                  onValueChange={(v) => setNewInvoice(prev => ({ ...prev, billingCycle: v }))}
                >
                  <SelectTrigger data-testid="select-billing-cycle">
                    <SelectValue placeholder="Select cycle" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="monthly">Monthly</SelectItem>
                    <SelectItem value="yearly">Yearly</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button 
                className="w-full" 
                onClick={() => createInvoiceMutation.mutate(newInvoice)}
                disabled={createInvoiceMutation.isPending || !newInvoice.tenantId || !newInvoice.amount}
                data-testid="button-submit-invoice"
              >
                {createInvoiceMutation.isPending ? "Creating..." : "Generate Invoice"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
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
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {invoices.map((invoice: any) => {
                  const tenant = tenants?.find(t => t.id === invoice.tenantId);
                  return (
                    <TableRow key={invoice.id} data-testid={`row-invoice-${invoice.id}`}>
                      <TableCell className="font-mono" data-testid={`text-invoice-id-${invoice.id}`}>
                        INV-{String(invoice.id).padStart(5, "0")}
                      </TableCell>
                      <TableCell data-testid={`text-invoice-tenant-${invoice.id}`}>
                        {tenant?.name || `Tenant #${invoice.tenantId}`}
                      </TableCell>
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
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          {invoice.status === "draft" && (
                            <Button 
                              variant="outline" 
                              size="sm"
                              onClick={() => updateStatusMutation.mutate({ id: invoice.id, status: "sent" })}
                              data-testid={`button-send-invoice-${invoice.id}`}
                            >
                              <Send className="w-3 h-3 mr-1" />
                              Send
                            </Button>
                          )}
                          {invoice.status === "sent" && (
                            <Button 
                              variant="outline" 
                              size="sm"
                              onClick={() => updateStatusMutation.mutate({ id: invoice.id, status: "paid" })}
                              data-testid={`button-mark-paid-${invoice.id}`}
                            >
                              Mark Paid
                            </Button>
                          )}
                          <Button variant="ghost" size="sm" data-testid={`button-view-invoice-${invoice.id}`}>
                            View
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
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
