import { useState } from "react";
import { useBrands, useCreateBrand, useDeleteBrand } from "@/hooks/use-brands";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Plus, Store, ExternalLink, Trash2 } from "lucide-react";
import { SiShopify } from "react-icons/si";

export default function Brands() {
  const { data: brands, isLoading } = useBrands();
  const { mutate: createBrand, isPending } = useCreateBrand();
  const { mutate: deleteBrand, isPending: isDeleting } = useDeleteBrand();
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

  const handleDelete = (brandId: number) => {
    deleteBrand(brandId);
  };

  return (
    <div className="space-y-8 animate-enter">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-3xl font-bold font-display tracking-tight text-foreground">Brands</h1>
          <p className="text-muted-foreground mt-1">Manage your e-commerce storefronts and Shopify connections.</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="bg-primary hover:bg-primary/90 shadow-lg shadow-primary/25" data-testid="button-add-brand">
              <Plus className="w-4 h-4 mr-2" />
              Add Brand
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Connect New Brand</DialogTitle>
              <DialogDescription>Add a new storefront and connect it to Shopify.</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Brand Name</label>
                <Input
                  value={newBrand.name}
                  onChange={(e) => setNewBrand({ ...newBrand, name: e.target.value })}
                  placeholder="My Store"
                  data-testid="input-brand-name"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Shopify Store URL</label>
                <div className="flex items-center gap-2">
                  <SiShopify className="w-5 h-5 text-green-600" />
                  <Input
                    value={newBrand.shopifyDomain}
                    onChange={(e) => setNewBrand({ ...newBrand, shopifyDomain: e.target.value })}
                    placeholder="https://your-store.myshopify.com"
                    data-testid="input-shopify-domain"
                  />
                </div>
                <p className="text-xs text-muted-foreground">Enter your Shopify admin URL to enable order sync and customer data.</p>
              </div>
              <Button onClick={handleCreate} disabled={isPending || !newBrand.name} className="w-full" data-testid="button-connect-brand">
                {isPending ? "Connecting..." : "Connect Brand"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {isLoading && <p>Loading brands...</p>}
        {brands?.map((brand) => (
          <Card key={brand.id} className="group hover:border-primary/50 transition-colors duration-300" data-testid={`card-brand-${brand.id}`}>
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <div className="p-2 bg-primary/10 rounded-lg text-primary">
                  <Store className="w-6 h-6" />
                </div>
                <div className="flex items-center gap-1">
                  {brand.shopifyDomain && (
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="opacity-0 group-hover:opacity-100 transition-opacity"
                      onClick={() => window.open(brand.shopifyDomain || '', '_blank')}
                      data-testid={`button-open-shopify-${brand.id}`}
                    >
                      <ExternalLink className="w-4 h-4" />
                    </Button>
                  )}
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="opacity-0 group-hover:opacity-100 transition-opacity text-destructive hover:text-destructive"
                        data-testid={`button-delete-brand-${brand.id}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Delete Brand</AlertDialogTitle>
                        <AlertDialogDescription>
                          Are you sure you want to delete "{brand.name}"? This action cannot be undone and will disconnect all associated integrations.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction 
                          onClick={() => handleDelete(brand.id)} 
                          disabled={isDeleting}
                          className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                          data-testid={`button-confirm-delete-${brand.id}`}
                        >
                          {isDeleting ? "Deleting..." : "Delete"}
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </div>
              <CardTitle className="mt-4">{brand.name}</CardTitle>
              <CardDescription className="flex items-center gap-2">
                {brand.shopifyDomain ? (
                  <>
                    <SiShopify className="w-4 h-4 text-green-600" />
                    <span className="truncate">{brand.shopifyDomain}</span>
                  </>
                ) : (
                  <span className="text-amber-600">No Shopify connected</span>
                )}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {brand.shopifyDomain && (
                <div className="flex items-center gap-2 text-xs text-green-600 bg-green-50 dark:bg-green-900/20 px-3 py-2 rounded-lg">
                  <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                  Shopify Connected
                </div>
              )}
            </CardContent>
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
