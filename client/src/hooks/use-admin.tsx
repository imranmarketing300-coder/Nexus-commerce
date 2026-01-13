import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, type InsertTenant } from "@shared/routes";
import { useToast } from "@/hooks/use-toast";

export function useTenants() {
  return useQuery({
    queryKey: [api.admin.tenants.list.path],
    queryFn: async () => {
      const res = await fetch(api.admin.tenants.list.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch tenants");
      return api.admin.tenants.list.responses[200].parse(await res.json());
    },
  });
}

export function useCreateTenant() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (data: InsertTenant) => {
      const validated = api.admin.tenants.create.input.parse(data);
      const res = await fetch(api.admin.tenants.create.path, {
        method: api.admin.tenants.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated),
        credentials: "include",
      });

      if (!res.ok) {
        if (res.status === 400) {
          const error = api.admin.tenants.create.responses[400].parse(await res.json());
          throw new Error(error.message);
        }
        throw new Error("Failed to create tenant");
      }
      return api.admin.tenants.create.responses[201].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.admin.tenants.list.path] });
      toast({ title: "Success", description: "Tenant created successfully" });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });
}
