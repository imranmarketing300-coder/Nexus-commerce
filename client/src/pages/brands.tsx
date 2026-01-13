import { useState } from "react";
import { useBrands, useCreateBrand } from "@/hooks/use-brands";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Plus, Store, ExternalLink } from "lucide-react";

export default function Brands() {
  const { data: brands, isLoading } = useBrands();
  const { mutate: createBrand, isPending } = useCreateBrand();
  const [open, setOpen] = useState(false);
  const [newBrand, setNewBrand] = useState({ name: "", shopifyDomain: "" });

  const handleCreate = () => {
    createBrand(newBrand, {
      onSuccess: () => {
        setOpen(false);
        setNewBrand({ name: "", shopifyDomain: "" });
      },
    });
  };

  return (
    <div className="space-y-8 animate-enter">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold font-display tracking-tight text-foreground">Brands</h1>
          <p className="text-muted-foreground mt-1">Manage your e-commerce storefronts.</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="bg-primary hover:bg-primary/90 shadow-lg shadow-primary/25">
              <Plus className="w-4 h-4 mr-2" />
              Add Brand
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Connect New Brand</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Brand Name</label>
                <Input
                  value={newBrand.name}
                  onChange={(e) => setNewBrand({ ...newBrand, name: e.target.value })}
                  placeholder="My Store"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Shopify Domain</label>
                <Input
                  value={newBrand.shopifyDomain}
                  onChange={(e) => setNewBrand({ ...newBrand, shopifyDomain: e.target.value })}
                  placeholder="store.myshopify.com"
                />
              </div>
              <Button onClick={handleCreate} disabled={isPending} className="w-full">
                {isPending ? "Connecting..." : "Connect Brand"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {isLoading && <p>Loading brands...</p>}
        {brands?.map((brand) => (
          <Card key={brand.id} className="group hover:border-primary/50 transition-colors duration-300">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="p-2 bg-primary/10 rounded-lg text-primary">
                  <Store className="w-6 h-6" />
                </div>
                <Button variant="ghost" size="icon" className="opacity-0 group-hover:opacity-100 transition-opacity">
                  <ExternalLink className="w-4 h-4" />
                </Button>
              </div>
              <CardTitle className="mt-4">{brand.name}</CardTitle>
              <CardDescription>{brand.shopifyDomain || "No domain connected"}</CardDescription>
            </CardHeader>
            <CardFooter className="text-xs text-muted-foreground border-t pt-4">
              Added {brand.createdAt && new Date(brand.createdAt).toLocaleDateString()}
            </CardFooter>
          </Card>
        ))}
        {brands?.length === 0 && (
          <div className="col-span-full py-12 text-center border-2 border-dashed border-border rounded-xl">
            <Store className="w-12 h-12 mx-auto text-muted-foreground/30 mb-3" />
            <h3 className="text-lg font-semibold text-muted-foreground">No brands connected</h3>
            <p className="text-sm text-muted-foreground/80">Connect your first Shopify store to get started.</p>
          </div>
        )}
      </div>
    </div>
  );
}
