import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, type InsertBrand } from "@shared/routes";
import { useToast } from "@/hooks/use-toast";

export function useBrands() {
  return useQuery({
    queryKey: [api.brands.list.path],
    queryFn: async () => {
      const res = await fetch(api.brands.list.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch brands");
      return api.brands.list.responses[200].parse(await res.json());
    },
  });
}

export function useCreateBrand() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (data: InsertBrand) => {
      const validated = api.brands.create.input.parse(data);
      const res = await fetch(api.brands.create.path, {
        method: api.brands.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated),
        credentials: "include",
      });

      if (!res.ok) throw new Error("Failed to create brand");
      return api.brands.create.responses[201].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.brands.list.path] });
      toast({ title: "Success", description: "Brand added successfully" });
    },
    onError: () => {
      toast({ title: "Error", description: "Could not create brand", variant: "destructive" });
    },
  });
}
