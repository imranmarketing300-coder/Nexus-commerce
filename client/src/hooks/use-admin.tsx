import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@shared/routes";
import { useToast } from "@/hooks/use-toast";
import { z } from "zod";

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

type CreateTenantInput = z.infer<typeof api.admin.tenants.create.input>;

export function useCreateTenant() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (data: CreateTenantInput) => {
      const res = await fetch(api.admin.tenants.create.path, {
        method: api.admin.tenants.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });

      if (!res.ok) {
        if (res.status === 403) {
          throw new Error("Access denied. Please log in as Founder.");
        }
        if (res.status === 401) {
          throw new Error("Please log in to continue.");
        }
        try {
          const errorData = await res.json();
          throw new Error(errorData.error || "Failed to create tenant");
        } catch {
          throw new Error("Failed to create tenant");
        }
      }
      return res.json();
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
