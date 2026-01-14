import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { 
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogHeader, 
  DialogTitle, 
  DialogFooter
} from "@/components/ui/dialog";
import { 
  Form, 
  FormControl, 
  FormField, 
  FormItem, 
  FormLabel, 
  FormMessage,
} from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useToast } from "@/hooks/use-toast";
import { Plus, Search, MoreVertical, Pencil, Trash2, Truck, Package } from "lucide-react";
import { z } from "zod";
import type { CourierAccount } from "@shared/schema";

const SERVICE_PROVIDERS = [
  "Leopards",
  "TCS",
  "Call Courier",
  "TRAX",
  "Swyft",
  "AHL",
  "PostEX",
  "BarqRaftar",
  "DHL",
  "FedEx",
  "UPS",
];

const SERVICE_TYPES = ["OverNight", "COD", "SameDay", "Standard", "Express"];
const ACCOUNT_TYPES = ["local", "corporate"];
const WEIGHT_UNITS = ["Kg", "Lb"];

const courierFormSchema = z.object({
  serviceProvider: z.string().min(1, "Service provider is required"),
  accountType: z.string().default("local"),
  location: z.string().optional(),
  serviceType: z.string().optional(),
  accessToken: z.string().optional(),
  bearerToken: z.string().optional(),
  clientId: z.string().optional(),
  clientSecret: z.string().optional(),
  accountNumber: z.string().optional(),
  username: z.string().optional(),
  password: z.string().optional(),
  consigneeName: z.string().optional(),
  consigneeEmail: z.string().email().optional().or(z.literal("")),
  consigneePhone: z.string().optional(),
  consigneeAddress: z.string().optional(),
  minimumWeight: z.string().optional(),
  weightUnit: z.string().default("Kg"),
  costCenterCode: z.string().optional(),
  city: z.string().optional(),
  fragile: z.boolean().default(false),
});

type CourierFormValues = z.infer<typeof courierFormSchema>;

export default function CourierAccounts() {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<CourierAccount | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState("active");

  const { data: accounts, isLoading } = useQuery<CourierAccount[]>({
    queryKey: ["/api/courier-accounts"],
  });

  const form = useForm<CourierFormValues>({
    resolver: zodResolver(courierFormSchema),
    defaultValues: {
      serviceProvider: "",
      accountType: "local",
      location: "",
      serviceType: "",
      accessToken: "",
      bearerToken: "",
      clientId: "",
      clientSecret: "",
      accountNumber: "",
      username: "",
      password: "",
      consigneeName: "",
      consigneeEmail: "",
      consigneePhone: "",
      consigneeAddress: "",
      minimumWeight: "",
      weightUnit: "Kg",
      costCenterCode: "",
      city: "",
      fragile: false,
    },
  });

  const createMutation = useMutation({
    mutationFn: async (values: CourierFormValues) => {
      const res = await apiRequest("POST", "/api/courier-accounts", values);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/courier-accounts"] });
      toast({ title: "Account created", description: "Courier account has been added successfully." });
      setOpen(false);
      form.reset();
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to create courier account.", variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, values }: { id: number; values: Partial<CourierFormValues> }) => {
      const res = await apiRequest("PATCH", `/api/courier-accounts/${id}`, values);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/courier-accounts"] });
      toast({ title: "Account updated", description: "Courier account has been updated." });
      setOpen(false);
      setEditingAccount(null);
      form.reset();
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to update courier account.", variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      const res = await apiRequest("DELETE", `/api/courier-accounts/${id}`);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/courier-accounts"] });
      toast({ title: "Account deleted", description: "Courier account has been removed." });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to delete courier account.", variant: "destructive" });
    },
  });

  const toggleStatusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: number; status: string }) => {
      const res = await apiRequest("PATCH", `/api/courier-accounts/${id}`, { status });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/courier-accounts"] });
      toast({ title: "Status updated", description: "Account status has been changed." });
    },
  });

  const openEditDialog = (account: CourierAccount) => {
    setEditingAccount(account);
    form.reset({
      serviceProvider: account.serviceProvider,
      accountType: account.accountType,
      location: account.location || "",
      serviceType: account.serviceType || "",
      accessToken: account.accessToken || "",
      bearerToken: account.bearerToken || "",
      clientId: account.clientId || "",
      clientSecret: account.clientSecret || "",
      accountNumber: account.accountNumber || "",
      username: account.username || "",
      password: account.password || "",
      consigneeName: account.consigneeName || "",
      consigneeEmail: account.consigneeEmail || "",
      consigneePhone: account.consigneePhone || "",
      consigneeAddress: account.consigneeAddress || "",
      minimumWeight: account.minimumWeight || "",
      weightUnit: account.weightUnit || "Kg",
      costCenterCode: account.costCenterCode || "",
      city: account.city || "",
      fragile: account.fragile || false,
    });
    setOpen(true);
  };

  const openCreateDialog = () => {
    setEditingAccount(null);
    form.reset();
    setOpen(true);
  };

  const onSubmit = (values: CourierFormValues) => {
    if (editingAccount) {
      updateMutation.mutate({ id: editingAccount.id, values });
    } else {
      createMutation.mutate(values);
    }
  };

  const filteredAccounts = accounts?.filter(account => {
    const matchesSearch = account.serviceProvider.toLowerCase().includes(searchQuery.toLowerCase()) ||
      account.location?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      account.consigneeAddress?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesTab = activeTab === "active" ? account.status === "active" : account.status === "inactive";
    return matchesSearch && matchesTab;
  }) || [];

  if (isLoading) {
    return (
      <div className="space-y-6 p-6" data-testid="loading-courier-accounts">
        <div className="flex items-center justify-between">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-10 w-36" />
        </div>
        <Skeleton className="h-96" />
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6" data-testid="courier-accounts-page">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold flex items-center gap-2" data-testid="text-page-title">
            <Truck className="h-6 w-6" />
            Accounts
          </h1>
          <p className="text-muted-foreground">Manage your courier service integrations</p>
        </div>
        <Button onClick={openCreateDialog} data-testid="button-add-account">
          <Plus className="h-4 w-4 mr-2" />
          Add Account
        </Button>
      </div>

      <div className="flex items-center gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
            data-testid="input-search"
          />
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="active" data-testid="tab-active">Active</TabsTrigger>
          <TabsTrigger value="inactive" data-testid="tab-inactive">Inactive</TabsTrigger>
        </TabsList>

        <TabsContent value={activeTab} className="mt-4">
          <Card>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Service</TableHead>
                  <TableHead>Account type</TableHead>
                  <TableHead>Location</TableHead>
                  <TableHead>Service type</TableHead>
                  <TableHead>Consignee Address</TableHead>
                  <TableHead className="w-12"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredAccounts.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-12">
                      <div className="flex flex-col items-center gap-2">
                        <Package className="h-12 w-12 text-muted-foreground" />
                        <p className="text-muted-foreground">No courier accounts found</p>
                        <p className="text-sm text-muted-foreground">
                          {activeTab === "active" 
                            ? "Add your first courier account to get started" 
                            : "No inactive accounts"}
                        </p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredAccounts.map((account) => (
                    <TableRow key={account.id} data-testid={`row-account-${account.id}`}>
                      <TableCell className="font-medium">{account.serviceProvider}</TableCell>
                      <TableCell>{account.accountType}</TableCell>
                      <TableCell>{account.location || "-"}</TableCell>
                      <TableCell>{account.serviceType || "-"}</TableCell>
                      <TableCell className="max-w-[200px] truncate">
                        {account.consigneeAddress || "-"}
                      </TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" data-testid={`button-menu-${account.id}`}>
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => openEditDialog(account)} data-testid={`menu-edit-${account.id}`}>
                              <Pencil className="h-4 w-4 mr-2" />
                              Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem 
                              onClick={() => toggleStatusMutation.mutate({ 
                                id: account.id, 
                                status: account.status === "active" ? "inactive" : "active" 
                              })}
                              data-testid={`menu-toggle-${account.id}`}
                            >
                              {account.status === "active" ? "Deactivate" : "Activate"}
                            </DropdownMenuItem>
                            <DropdownMenuItem 
                              onClick={() => deleteMutation.mutate(account.id)}
                              className="text-destructive"
                              data-testid={`menu-delete-${account.id}`}
                            >
                              <Trash2 className="h-4 w-4 mr-2" />
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle data-testid="text-dialog-title">
              {editingAccount ? "Edit Account" : "Add Account"}
            </DialogTitle>
            <DialogDescription>
              {editingAccount 
                ? "Update your courier account settings" 
                : "Configure a new courier service account"}
            </DialogDescription>
          </DialogHeader>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-4">
                  <h3 className="font-semibold text-primary">Integration Details</h3>
                  
                  <FormField
                    control={form.control}
                    name="serviceProvider"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Service Provider</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger data-testid="select-provider">
                              <SelectValue placeholder="Select provider" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {SERVICE_PROVIDERS.map((provider) => (
                              <SelectItem key={provider} value={provider}>{provider}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="accessToken"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Access Token</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="Enter access token" data-testid="input-access-token" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="bearerToken"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Bearer Token</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="Enter bearer token" data-testid="input-bearer-token" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="clientId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Client ID</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="Enter client ID" data-testid="input-client-id" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="clientSecret"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Client Secret</FormLabel>
                        <FormControl>
                          <Input {...field} type="password" placeholder="Enter client secret" data-testid="input-client-secret" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="accountNumber"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Account Number</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="Enter account number" data-testid="input-account-number" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="username"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Username</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="Enter username" data-testid="input-username" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="password"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Password</FormLabel>
                        <FormControl>
                          <Input {...field} type="password" placeholder="Enter password" data-testid="input-password" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="minimumWeight"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Minimum Weight</FormLabel>
                          <FormControl>
                            <Input {...field} placeholder="0.5" data-testid="input-min-weight" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="weightUnit"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Weight In</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger data-testid="select-weight-unit">
                                <SelectValue />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {WEIGHT_UNITS.map((unit) => (
                                <SelectItem key={unit} value={unit}>{unit}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <FormField
                    control={form.control}
                    name="costCenterCode"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Cost Center Code</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="Enter cost center code" data-testid="input-cost-center" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="serviceType"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Service Type</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger data-testid="select-service-type">
                              <SelectValue placeholder="Select service type" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {SERVICE_TYPES.map((type) => (
                              <SelectItem key={type} value={type}>{type}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="fragile"
                    render={({ field }) => (
                      <FormItem className="flex items-center gap-2">
                        <FormControl>
                          <Checkbox 
                            checked={field.value} 
                            onCheckedChange={field.onChange}
                            data-testid="checkbox-fragile"
                          />
                        </FormControl>
                        <FormLabel className="!mt-0">Fragile</FormLabel>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="space-y-4">
                  <h3 className="font-semibold text-primary">Consignee Information</h3>

                  <FormField
                    control={form.control}
                    name="consigneeName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Name</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="Enter consignee name" data-testid="input-consignee-name" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="consigneeEmail"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Email</FormLabel>
                        <FormControl>
                          <Input {...field} type="email" placeholder="email@example.com" data-testid="input-consignee-email" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="consigneePhone"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Phone</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="Enter phone number" data-testid="input-consignee-phone" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="consigneeAddress"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Address</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="Enter address" data-testid="input-consignee-address" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="city"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>City</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="Enter city" data-testid="input-city" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="location"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Location</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="Enter location" data-testid="input-location" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="accountType"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Account Type</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger data-testid="select-account-type">
                              <SelectValue />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {ACCOUNT_TYPES.map((type) => (
                              <SelectItem key={type} value={type}>{type}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </div>

              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setOpen(false)} data-testid="button-cancel">
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  disabled={createMutation.isPending || updateMutation.isPending}
                  data-testid="button-submit"
                >
                  {editingAccount ? "Update" : "Create Tenant"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
