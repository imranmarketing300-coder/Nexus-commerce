import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Package, Search, DollarSign, Truck, CheckCircle, Clock, XCircle, RefreshCcw, CalendarIcon, MoreVertical, CheckCheck, Ban, MessageSquare } from "lucide-react";
import { SiShopify } from "react-icons/si";
import { useState } from "react";
import { format, subYears, isWithinInterval, parseISO, startOfDay, endOfDay } from "date-fns";
import { DateRange } from "react-day-picker";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

type Order = {
  id: number;
  externalOrderId: string | null;
  customerName: string;
  customerEmail: string | null;
  customerPhone: string | null;
  amount: string;
  currency: string | null;
  status: string;
  paymentStatus: string;
  notes: string | null;
  tags: string[] | null;
  createdAt: string;
};

const statusConfig = {
  pending: { label: "Pending", icon: Clock, color: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400" },
  paid: { label: "Paid", icon: DollarSign, color: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400" },
  shipped: { label: "Shipped", icon: Truck, color: "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400" },
  delivered: { label: "Delivered", icon: CheckCircle, color: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400" },
  cancelled: { label: "Cancelled", icon: XCircle, color: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400" },
  refunded: { label: "Refunded", icon: RefreshCcw, color: "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400" },
};

export default function ShopifyOrders() {
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [orderNotes, setOrderNotes] = useState("");
  const [cancelReason, setCancelReason] = useState("");
  const [showCancelDialog, setShowCancelDialog] = useState(false);
  const [showNotesDialog, setShowNotesDialog] = useState(false);
  
  const twoYearsAgo = subYears(new Date(), 2);
  const [dateRange, setDateRange] = useState<DateRange | undefined>({
    from: twoYearsAgo,
    to: new Date(),
  });

  const { data: orders, isLoading } = useQuery<Order[]>({
    queryKey: ["/api/shopify/orders"],
  });

  const confirmMutation = useMutation({
    mutationFn: async (orderId: number) => {
      const res = await apiRequest("POST", `/api/shopify/orders/${orderId}/confirm`);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/shopify/orders"] });
      toast({ title: "Order confirmed", description: "Order has been confirmed and synced to Shopify." });
      setSelectedOrder(null);
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to confirm order.", variant: "destructive" });
    },
  });

  const cancelMutation = useMutation({
    mutationFn: async ({ orderId, reason }: { orderId: number; reason: string }) => {
      const res = await apiRequest("POST", `/api/shopify/orders/${orderId}/cancel`, { reason });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/shopify/orders"] });
      toast({ title: "Order cancelled", description: "Order has been cancelled and synced to Shopify." });
      setShowCancelDialog(false);
      setSelectedOrder(null);
      setCancelReason("");
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to cancel order.", variant: "destructive" });
    },
  });

  const updateNotesMutation = useMutation({
    mutationFn: async ({ orderId, notes }: { orderId: number; notes: string }) => {
      const res = await apiRequest("PATCH", `/api/shopify/orders/${orderId}`, { notes });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/shopify/orders"] });
      toast({ title: "Notes updated", description: "Order notes have been saved and synced to Shopify." });
      setShowNotesDialog(false);
      setSelectedOrder(null);
      setOrderNotes("");
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to update notes.", variant: "destructive" });
    },
  });

  const filteredOrders = orders?.filter((order) => {
    const matchesSearch = 
      order.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (order.externalOrderId || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
      (order.customerEmail || "").toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === "all" || order.status === statusFilter;
    
    const orderDate = parseISO(order.createdAt);
    const matchesDate = dateRange?.from && dateRange?.to 
      ? isWithinInterval(orderDate, { start: startOfDay(dateRange.from), end: endOfDay(dateRange.to) })
      : true;
    
    return matchesSearch && matchesStatus && matchesDate;
  });

  const totalRevenue = orders?.reduce((sum, order) => {
    if (order.status !== 'cancelled') {
      return sum + parseFloat(order.amount || "0");
    }
    return sum;
  }, 0) || 0;

  const openNotesDialog = (order: Order) => {
    setSelectedOrder(order);
    setOrderNotes(order.notes || "");
    setShowNotesDialog(true);
  };

  const openCancelDialog = (order: Order) => {
    setSelectedOrder(order);
    setCancelReason("");
    setShowCancelDialog(true);
  };

  return (
    <div className="space-y-8 animate-enter">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-green-100 dark:bg-green-900/30 rounded-lg">
            <SiShopify className="w-6 h-6 text-green-600" />
          </div>
          <div>
            <h1 className="text-3xl font-bold font-display tracking-tight text-foreground">Shopify Orders</h1>
            <p className="text-muted-foreground mt-1">Manage and track all your store orders in one place.</p>
          </div>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Orders</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-total-orders">{orders?.length || 0}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Revenue</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-revenue">${totalRevenue.toFixed(2)}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending</CardTitle>
            <Clock className="h-4 w-4 text-yellow-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-pending">
              {orders?.filter(o => o.status === 'pending').length || 0}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Shipped</CardTitle>
            <Truck className="h-4 w-4 text-purple-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-shipped">
              {orders?.filter(o => o.status === 'shipped').length || 0}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <CardTitle>Orders</CardTitle>
            <div className="flex items-center gap-3 flex-wrap">
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="justify-start text-left font-normal" data-testid="button-date-range">
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {dateRange?.from ? (
                      dateRange.to ? (
                        <>
                          {format(dateRange.from, "MMM d, yyyy")} - {format(dateRange.to, "MMM d, yyyy")}
                        </>
                      ) : (
                        format(dateRange.from, "MMM d, yyyy")
                      )
                    ) : (
                      <span>Pick a date range</span>
                    )}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="range"
                    defaultMonth={dateRange?.from}
                    selected={dateRange}
                    onSelect={setDateRange}
                    numberOfMonths={2}
                    disabled={{ before: twoYearsAgo, after: new Date() }}
                    data-testid="calendar-date-range"
                  />
                  <div className="p-3 border-t flex gap-2">
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={() => setDateRange({ from: subYears(new Date(), 2), to: new Date() })}
                      data-testid="button-reset-dates"
                    >
                      Last 2 Years
                    </Button>
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={() => setDateRange({ from: subYears(new Date(), 1), to: new Date() })}
                      data-testid="button-last-year"
                    >
                      Last Year
                    </Button>
                  </div>
                </PopoverContent>
              </Popover>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Search orders..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9 w-64"
                  data-testid="input-search-orders"
                />
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-40" data-testid="select-status-filter">
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="paid">Paid</SelectItem>
                  <SelectItem value="shipped">Shipped</SelectItem>
                  <SelectItem value="delivered">Delivered</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                  <SelectItem value="refunded">Refunded</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8 text-muted-foreground">Loading orders...</div>
          ) : filteredOrders?.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">No orders found</div>
          ) : (
            <div className="space-y-4">
              {filteredOrders?.map((order) => {
                const status = order.status as keyof typeof statusConfig;
                const config = statusConfig[status] || statusConfig.pending;
                const StatusIcon = config.icon;
                return (
                  <div 
                    key={order.id} 
                    className="flex items-center justify-between gap-4 p-4 border rounded-lg hover:bg-secondary/30 transition-colors"
                    data-testid={`order-row-${order.id}`}
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <div className="p-2 bg-secondary rounded-lg">
                        <Package className="w-5 h-5 text-muted-foreground" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-semibold">#{order.externalOrderId || order.id}</span>
                          <Badge className={config.color} variant="secondary">
                            <StatusIcon className="w-3 h-3 mr-1" />
                            {config.label}
                          </Badge>
                          <Badge variant="outline" className="text-xs">
                            {order.paymentStatus}
                          </Badge>
                          {order.notes && (
                            <Badge variant="secondary" className="text-xs">
                              <MessageSquare className="w-3 h-3 mr-1" />
                              Has notes
                            </Badge>
                          )}
                        </div>
                        <p className="text-sm text-muted-foreground truncate">
                          {order.customerName}{order.customerEmail ? ` - ${order.customerEmail}` : ""}
                        </p>
                        {order.customerPhone && (
                          <p className="text-xs text-muted-foreground">{order.customerPhone}</p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-4 shrink-0">
                      <div className="text-right">
                        <div className="font-bold text-lg">${parseFloat(order.amount || "0").toFixed(2)}</div>
                        <div className="text-xs text-muted-foreground">
                          {new Date(order.createdAt).toLocaleDateString()}
                        </div>
                      </div>
                      <Popover>
                        <PopoverTrigger asChild>
                          <Button variant="ghost" size="icon" data-testid={`button-order-actions-${order.id}`}>
                            <MoreVertical className="w-4 h-4" />
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-48 p-2" align="end">
                          <div className="space-y-1">
                            {order.status === "pending" && (
                              <Button
                                variant="ghost"
                                className="w-full justify-start"
                                onClick={() => confirmMutation.mutate(order.id)}
                                disabled={confirmMutation.isPending}
                                data-testid={`button-confirm-order-${order.id}`}
                              >
                                <CheckCheck className="w-4 h-4 mr-2" />
                                Confirm Order
                              </Button>
                            )}
                            <Button
                              variant="ghost"
                              className="w-full justify-start"
                              onClick={() => openNotesDialog(order)}
                              data-testid={`button-add-notes-${order.id}`}
                            >
                              <MessageSquare className="w-4 h-4 mr-2" />
                              {order.notes ? "Edit Notes" : "Add Notes"}
                            </Button>
                            {order.status !== "cancelled" && order.status !== "refunded" && (
                              <Button
                                variant="ghost"
                                className="w-full justify-start text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-900/20"
                                onClick={() => openCancelDialog(order)}
                                data-testid={`button-cancel-order-${order.id}`}
                              >
                                <Ban className="w-4 h-4 mr-2" />
                                Cancel Order
                              </Button>
                            )}
                          </div>
                        </PopoverContent>
                      </Popover>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={showNotesDialog} onOpenChange={setShowNotesDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Order Notes</DialogTitle>
            <DialogDescription>
              Add or edit notes for order #{selectedOrder?.externalOrderId || selectedOrder?.id}. 
              Notes will be synced to your Shopify store.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <Textarea
              placeholder="Enter notes for this order..."
              value={orderNotes}
              onChange={(e) => setOrderNotes(e.target.value)}
              className="min-h-32"
              data-testid="textarea-order-notes"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowNotesDialog(false)} data-testid="button-cancel-notes">
              Cancel
            </Button>
            <Button 
              onClick={() => selectedOrder && updateNotesMutation.mutate({ orderId: selectedOrder.id, notes: orderNotes })}
              disabled={updateNotesMutation.isPending}
              data-testid="button-save-notes"
            >
              {updateNotesMutation.isPending ? "Saving..." : "Save Notes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showCancelDialog} onOpenChange={setShowCancelDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cancel Order</DialogTitle>
            <DialogDescription>
              Are you sure you want to cancel order #{selectedOrder?.externalOrderId || selectedOrder?.id}? 
              This action will be synced to Shopify.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4 space-y-2">
            <Textarea
              placeholder="Enter a reason for cancellation..."
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              className="min-h-24"
              data-testid="textarea-cancel-reason"
            />
            <p className="text-xs text-muted-foreground">
              {cancelReason.trim() ? "" : "If left empty, will default to \"Customer requested cancellation\""}
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCancelDialog(false)} data-testid="button-cancel-cancel">
              Keep Order
            </Button>
            <Button 
              variant="destructive"
              onClick={() => selectedOrder && cancelMutation.mutate({ 
                orderId: selectedOrder.id, 
                reason: cancelReason.trim() || "Customer requested cancellation"
              })}
              disabled={cancelMutation.isPending}
              data-testid="button-confirm-cancel"
            >
              {cancelMutation.isPending ? "Cancelling..." : "Cancel Order"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
