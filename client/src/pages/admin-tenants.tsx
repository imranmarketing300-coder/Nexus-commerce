import { useState } from "react";
import { useTenants, useCreateTenant } from "@/hooks/use-admin";
import { useUser } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Plus, Building2, Search, Eye } from "lucide-react";
import { SiWhatsapp, SiFacebook, SiInstagram, SiShopify } from "react-icons/si";
import { Link } from "wouter";

const PLAN_CHANNELS: Record<string, string[]> = {
  free: ["whatsapp"],
  pro: ["whatsapp", "facebook", "instagram"],
  enterprise: ["whatsapp", "facebook", "instagram", "shopify"],
};

const ALL_CHANNELS = [
  { id: "whatsapp", name: "WhatsApp", icon: SiWhatsapp, color: "text-green-500" },
  { id: "facebook", name: "Facebook", icon: SiFacebook, color: "text-blue-600" },
  { id: "instagram", name: "Instagram", icon: SiInstagram, color: "text-pink-500" },
  { id: "shopify", name: "Shopify", icon: SiShopify, color: "text-green-600" },
];

export default function AdminTenants() {
  const { data: user } = useUser();
  const [, setLocation] = useLocation();
  const { data: tenants, isLoading } = useTenants();
  const { mutate: createTenant, isPending } = useCreateTenant();
  const [open, setOpen] = useState(false);
  const [newTenant, setNewTenant] = useState({
    name: "",
    slug: "",
    plan: "free",
    allowedChannels: ["whatsapp"] as string[],
  });

  if (user?.role !== "FOUNDER_SUPER_ADMIN") {
    setLocation("/");
    return null;
  }

  const handlePlanChange = (plan: string) => {
    const defaultChannels = PLAN_CHANNELS[plan] || ["whatsapp"];
    setNewTenant({ ...newTenant, plan, allowedChannels: defaultChannels });
  };

  const toggleChannel = (channelId: string) => {
    const current = newTenant.allowedChannels;
    if (current.includes(channelId)) {
      if (current.length > 1) {
        setNewTenant({ ...newTenant, allowedChannels: current.filter(c => c !== channelId) });
      }
    } else {
      setNewTenant({ ...newTenant, allowedChannels: [...current, channelId] });
    }
  };

  const handleCreate = () => {
    if (!newTenant.name.trim() || !newTenant.slug.trim()) return;
    createTenant(newTenant, {
      onSuccess: () => {
        setOpen(false);
        setNewTenant({ name: "", slug: "", plan: "free", allowedChannels: ["whatsapp"] });
      },
    });
  };

  return (
    <div className="space-y-8 animate-enter">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold font-display tracking-tight text-foreground">Tenants</h1>
          <p className="text-muted-foreground mt-1">Manage organizations and their subscription plans.</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="bg-primary hover:bg-primary/90 shadow-lg shadow-primary/25" data-testid="button-add-tenant">
              <Plus className="w-4 h-4 mr-2" />
              Add Tenant
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Create New Tenant</DialogTitle>
            </DialogHeader>
            <div className="space-y-5 py-4">
              <div className="space-y-2">
                <Label htmlFor="tenant-name">Organization Name</Label>
                <Input
                  id="tenant-name"
                  value={newTenant.name}
                  onChange={(e) => setNewTenant({ ...newTenant, name: e.target.value })}
                  placeholder="Acme Corp"
                  data-testid="input-tenant-name"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="tenant-slug">Slug (unique identifier)</Label>
                <Input
                  id="tenant-slug"
                  value={newTenant.slug}
                  onChange={(e) => setNewTenant({ ...newTenant, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '') })}
                  placeholder="acme-corp"
                  data-testid="input-tenant-slug"
                />
              </div>
              <div className="space-y-2">
                <Label>Subscription Plan</Label>
                <Select value={newTenant.plan} onValueChange={handlePlanChange}>
                  <SelectTrigger data-testid="select-plan">
                    <SelectValue placeholder="Select a plan" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="free">Free - Basic features, WhatsApp only</SelectItem>
                    <SelectItem value="pro">Pro - All social channels included</SelectItem>
                    <SelectItem value="enterprise">Enterprise - Full access + Shopify</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-3">
                <Label>Channel Access</Label>
                <p className="text-xs text-muted-foreground">Select which channels this tenant can use</p>
                <div className="grid grid-cols-2 gap-3">
                  {ALL_CHANNELS.map((channel) => {
                    const Icon = channel.icon;
                    const isChecked = newTenant.allowedChannels.includes(channel.id);
                    return (
                      <div
                        key={channel.id}
                        className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${
                          isChecked ? "border-primary bg-primary/5" : "border-border hover:border-muted-foreground/50"
                        }`}
                        onClick={() => toggleChannel(channel.id)}
                        data-testid={`channel-${channel.id}`}
                      >
                        <Checkbox
                          checked={isChecked}
                          onCheckedChange={() => toggleChannel(channel.id)}
                          data-testid={`checkbox-${channel.id}`}
                        />
                        <Icon className={`w-4 h-4 ${channel.color}`} />
                        <span className="text-sm font-medium">{channel.name}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
              <Button
                onClick={handleCreate}
                disabled={isPending || !newTenant.name.trim() || !newTenant.slug.trim()}
                className="w-full"
                data-testid="button-create-tenant"
              >
                {isPending ? "Creating..." : "Create Tenant"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="rounded-xl border border-border bg-card shadow-sm overflow-hidden">
        <div className="p-4 border-b border-border bg-secondary/10 flex items-center gap-2">
          <Search className="w-4 h-4 text-muted-foreground" />
          <Input className="max-w-xs h-8 bg-transparent border-0 placeholder:text-muted-foreground focus-visible:ring-0 px-0" placeholder="Search tenants..." data-testid="input-search-tenants" />
        </div>
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>ID</TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Slug</TableHead>
              <TableHead>Plan</TableHead>
              <TableHead>Channels</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Created</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-8">Loading...</TableCell>
              </TableRow>
            ) : tenants?.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                  No tenants yet. Create your first tenant to get started.
                </TableCell>
              </TableRow>
            ) : tenants?.map((tenant) => (
              <TableRow key={tenant.id} className="group" data-testid={`row-tenant-${tenant.id}`}>
                <TableCell className="font-mono text-xs text-muted-foreground">#{tenant.id}</TableCell>
                <TableCell className="font-medium text-foreground" data-testid={`text-tenant-name-${tenant.id}`}>{tenant.name}</TableCell>
                <TableCell className="text-muted-foreground">{tenant.slug}</TableCell>
                <TableCell>
                  <Badge variant={tenant.plan === "enterprise" ? "default" : "secondary"} data-testid={`badge-plan-${tenant.id}`}>
                    {tenant.plan}
                  </Badge>
                </TableCell>
                <TableCell>
                  <div className="flex gap-1">
                    {(tenant.allowedChannels || []).map((ch: string) => {
                      const channel = ALL_CHANNELS.find(c => c.id === ch);
                      if (!channel) return null;
                      const Icon = channel.icon;
                      return <Icon key={ch} className={`w-4 h-4 ${channel.color}`} title={channel.name} />;
                    })}
                  </div>
                </TableCell>
                <TableCell>
                  <Badge 
                    variant={tenant.status === "active" ? "default" : tenant.status === "trial" ? "secondary" : "destructive"}
                    data-testid={`badge-status-${tenant.id}`}
                  >
                    {tenant.status}
                  </Badge>
                </TableCell>
                <TableCell className="text-muted-foreground text-xs">
                  {tenant.createdAt && new Date(tenant.createdAt).toLocaleDateString()}
                </TableCell>
                <TableCell>
                  <Link href={`/founder/tenants/${tenant.id}`}>
                    <Button variant="ghost" size="sm" data-testid={`button-view-tenant-${tenant.id}`}>
                      <Eye className="w-4 h-4 mr-1" />
                      View
                    </Button>
                  </Link>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
