import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { RefreshCw, FileText, CheckCircle, Clock, XCircle, MessageSquare, Megaphone } from "lucide-react";
import { SiWhatsapp } from "react-icons/si";

export default function WhatsappTemplates() {
  const { data: templatesData, isLoading } = useQuery({ 
    queryKey: ["/api/whatsapp/templates"] 
  });
  const templates = Array.isArray(templatesData) ? templatesData : [];

  const syncMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("POST", "/api/whatsapp/templates/sync", {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/whatsapp/templates"] });
    },
  });

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "APPROVED":
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      case "PENDING":
        return <Clock className="w-4 h-4 text-yellow-500" />;
      case "REJECTED":
        return <XCircle className="w-4 h-4 text-red-500" />;
      default:
        return null;
    }
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case "MARKETING":
        return <Megaphone className="w-4 h-4" />;
      case "UTILITY":
        return <MessageSquare className="w-4 h-4" />;
      case "AUTHENTICATION":
        return <FileText className="w-4 h-4" />;
      default:
        return null;
    }
  };

  const approvedCount = templates.filter((t: any) => t.status === "APPROVED").length;
  const pendingCount = templates.filter((t: any) => t.status === "PENDING").length;
  const rejectedCount = templates.filter((t: any) => t.status === "REJECTED").length;

  return (
    <div className="space-y-6" data-testid="page-whatsapp-templates">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2" data-testid="text-page-title">
            <SiWhatsapp className="w-6 h-6 text-green-500" />
            WhatsApp Templates
          </h1>
          <p className="text-muted-foreground">Manage your WhatsApp Business API message templates</p>
        </div>
        <Button 
          onClick={() => syncMutation.mutate()}
          disabled={syncMutation.isPending}
          data-testid="button-sync-templates"
        >
          <RefreshCw className={`w-4 h-4 mr-2 ${syncMutation.isPending ? "animate-spin" : ""}`} />
          {syncMutation.isPending ? "Syncing..." : "Sync Templates"}
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card data-testid="card-approved-count">
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Approved</CardTitle>
            <CheckCircle className="w-4 h-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600" data-testid="text-approved-count">{approvedCount}</div>
            <p className="text-xs text-muted-foreground">Ready to send</p>
          </CardContent>
        </Card>
        <Card data-testid="card-pending-count">
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending</CardTitle>
            <Clock className="w-4 h-4 text-yellow-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-600" data-testid="text-pending-count">{pendingCount}</div>
            <p className="text-xs text-muted-foreground">Awaiting approval</p>
          </CardContent>
        </Card>
        <Card data-testid="card-rejected-count">
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Rejected</CardTitle>
            <XCircle className="w-4 h-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600" data-testid="text-rejected-count">{rejectedCount}</div>
            <p className="text-xs text-muted-foreground">Need revision</p>
          </CardContent>
        </Card>
      </div>

      <Card data-testid="card-templates-list">
        <CardHeader>
          <CardTitle>Message Templates</CardTitle>
          <CardDescription>Templates synced from WhatsApp Business API</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8 text-muted-foreground">Loading templates...</div>
          ) : templates.length === 0 ? (
            <div className="text-center py-8">
              <SiWhatsapp className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
              <p className="text-muted-foreground mb-4">No templates found. Sync from WhatsApp Business API to get started.</p>
              <Button onClick={() => syncMutation.mutate()} disabled={syncMutation.isPending} data-testid="button-sync-empty">
                <RefreshCw className="w-4 h-4 mr-2" />
                Sync Now
              </Button>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Template Name</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Language</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Last Synced</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {templates.map((template: any) => (
                  <TableRow key={template.id} data-testid={`row-template-${template.id}`}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <SiWhatsapp className="w-4 h-4 text-green-500" />
                        <span className="font-medium" data-testid={`text-template-name-${template.id}`}>{template.name}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="flex items-center gap-1 w-fit" data-testid={`badge-category-${template.id}`}>
                        {getCategoryIcon(template.category)}
                        {template.category}
                      </Badge>
                    </TableCell>
                    <TableCell data-testid={`text-language-${template.id}`}>{template.language.toUpperCase()}</TableCell>
                    <TableCell>
                      <Badge 
                        variant={template.status === "APPROVED" ? "default" : template.status === "PENDING" ? "secondary" : "destructive"}
                        className="flex items-center gap-1 w-fit"
                        data-testid={`badge-status-${template.id}`}
                      >
                        {getStatusIcon(template.status)}
                        {template.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground" data-testid={`text-synced-${template.id}`}>
                      {template.lastSyncedAt ? new Date(template.lastSyncedAt).toLocaleDateString() : "Never"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
