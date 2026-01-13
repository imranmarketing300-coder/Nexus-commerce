import { useState } from "react";
import { useTenants, useCreateTenant } from "@/hooks/use-admin";
import { useUser } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Plus, Building2, Search, Eye } from "lucide-react";
import { Link } from "wouter";

export default function AdminTenants() {
  const { data: user } = useUser();
  const [, setLocation] = useLocation();
  const { data: tenants, isLoading } = useTenants();
  const { mutate: createTenant, isPending } = useCreateTenant();
  const [open, setOpen] = useState(false);
  const [newTenant, setNewTenant] = useState({ name: "", slug: "", plan: "free" });

  if (user?.role !== "FOUNDER_SUPER_ADMIN") {
    setLocation("/");
    return null;
  }

  const handleCreate = () => {
    createTenant(newTenant, {
      onSuccess: () => {
        setOpen(false);
        setNewTenant({ name: "", slug: "", plan: "free" });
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
            <Button className="bg-primary hover:bg-primary/90 shadow-lg shadow-primary/25">
              <Plus className="w-4 h-4 mr-2" />
              Add Tenant
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create New Tenant</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Name</label>
                <Input
                  value={newTenant.name}
                  onChange={(e) => setNewTenant({ ...newTenant, name: e.target.value })}
                  placeholder="Acme Corp"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Slug</label>
                <Input
                  value={newTenant.slug}
                  onChange={(e) => setNewTenant({ ...newTenant, slug: e.target.value })}
                  placeholder="acme-corp"
                />
              </div>
              <Button onClick={handleCreate} disabled={isPending} className="w-full">
                {isPending ? "Creating..." : "Create Tenant"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="rounded-xl border border-border bg-card shadow-sm overflow-hidden">
        <div className="p-4 border-b border-border bg-secondary/10 flex items-center gap-2">
          <Search className="w-4 h-4 text-muted-foreground" />
          <Input className="max-w-xs h-8 bg-transparent border-0 placeholder:text-muted-foreground focus-visible:ring-0 px-0" placeholder="Search tenants..." />
        </div>
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>ID</TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Slug</TableHead>
              <TableHead>Plan</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Created</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-8">Loading...</TableCell>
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
