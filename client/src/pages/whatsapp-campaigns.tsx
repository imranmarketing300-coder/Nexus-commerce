import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Send, Clock, CheckCircle, Pause, AlertCircle, Megaphone } from "lucide-react";
import { SiWhatsapp } from "react-icons/si";

export default function WhatsappCampaigns() {
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newCampaign, setNewCampaign] = useState({ name: "", templateId: "" });

  const { data: campaignsData, isLoading } = useQuery({ 
    queryKey: ["/api/whatsapp/campaigns"] 
  });
  const campaigns = Array.isArray(campaignsData) ? campaignsData : [];

  const { data: templatesData } = useQuery({ 
    queryKey: ["/api/whatsapp/templates"] 
  });
  const templates = Array.isArray(templatesData) ? templatesData : [];
  const approvedTemplates = templates.filter((t: any) => t.status === "APPROVED");

  const { data: segmentsData } = useQuery({ 
    queryKey: ["/api/whatsapp/segments"] 
  });
  const segments = Array.isArray(segmentsData) ? segmentsData : [];

  const createCampaignMutation = useMutation({
    mutationFn: async (data: { name: string; templateId: number }) => {
      return apiRequest("POST", "/api/whatsapp/campaigns", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/whatsapp/campaigns"] });
      setIsCreateOpen(false);
      setNewCampaign({ name: "", templateId: "" });
    },
  });

  const updateStatusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: number; status: string }) => {
      return apiRequest("PATCH", `/api/whatsapp/campaigns/${id}/status`, { status });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/whatsapp/campaigns"] });
    },
  });

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "completed":
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      case "scheduled":
      case "sending":
        return <Clock className="w-4 h-4 text-blue-500" />;
      case "paused":
        return <Pause className="w-4 h-4 text-yellow-500" />;
      case "failed":
        return <AlertCircle className="w-4 h-4 text-red-500" />;
      default:
        return <Send className="w-4 h-4 text-muted-foreground" />;
    }
  };

  const handleCreate = () => {
    if (newCampaign.name && newCampaign.templateId) {
      createCampaignMutation.mutate({
        name: newCampaign.name,
        templateId: Number(newCampaign.templateId),
      });
    }
  };

  const draftCount = campaigns.filter((c: any) => c.status === "draft").length;
  const scheduledCount = campaigns.filter((c: any) => c.status === "scheduled" || c.status === "sending").length;
  const completedCount = campaigns.filter((c: any) => c.status === "completed").length;

  return (
    <div className="space-y-6" data-testid="page-whatsapp-campaigns">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2" data-testid="text-page-title">
            <Megaphone className="w-6 h-6 text-green-500" />
            WhatsApp Campaigns
          </h1>
          <p className="text-muted-foreground">Create and manage marketing broadcast campaigns</p>
        </div>
        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          <DialogTrigger asChild>
            <Button data-testid="button-create-campaign">
              <Plus className="w-4 h-4 mr-2" />
              New Campaign
            </Button>
          </DialogTrigger>
          <DialogContent aria-describedby="create-campaign-desc">
            <DialogHeader>
              <DialogTitle>Create Campaign</DialogTitle>
              <DialogDescription id="create-campaign-desc">
                Create a new WhatsApp marketing campaign using an approved template.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 pt-4">
              <div className="space-y-2">
                <Label htmlFor="campaign-name">Campaign Name</Label>
                <Input
                  id="campaign-name"
                  placeholder="Summer Sale Campaign"
                  value={newCampaign.name}
                  onChange={(e) => setNewCampaign(prev => ({ ...prev, name: e.target.value }))}
                  data-testid="input-campaign-name"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="template-select">Select Template</Label>
                {approvedTemplates.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No approved templates available. Sync templates first.</p>
                ) : (
                  <Select 
                    value={newCampaign.templateId} 
                    onValueChange={(v) => setNewCampaign(prev => ({ ...prev, templateId: v }))}
                  >
                    <SelectTrigger data-testid="select-template">
                      <SelectValue placeholder="Choose a template" />
                    </SelectTrigger>
                    <SelectContent>
                      {approvedTemplates.map((template: any) => (
                        <SelectItem 
                          key={template.id} 
                          value={String(template.id)}
                          data-testid={`option-template-${template.id}`}
                        >
                          {template.name} ({template.category})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </div>
              <div className="flex justify-end gap-2 pt-4">
                <Button variant="outline" onClick={() => setIsCreateOpen(false)} data-testid="button-cancel">
                  Cancel
                </Button>
                <Button 
                  onClick={handleCreate}
                  disabled={!newCampaign.name || !newCampaign.templateId || createCampaignMutation.isPending}
                  data-testid="button-save-campaign"
                >
                  {createCampaignMutation.isPending ? "Creating..." : "Create Campaign"}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card data-testid="card-draft-count">
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Draft</CardTitle>
            <Send className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-draft-count">{draftCount}</div>
            <p className="text-xs text-muted-foreground">Ready to schedule</p>
          </CardContent>
        </Card>
        <Card data-testid="card-scheduled-count">
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active</CardTitle>
            <Clock className="w-4 h-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600" data-testid="text-scheduled-count">{scheduledCount}</div>
            <p className="text-xs text-muted-foreground">Scheduled or sending</p>
          </CardContent>
        </Card>
        <Card data-testid="card-completed-count">
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Completed</CardTitle>
            <CheckCircle className="w-4 h-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600" data-testid="text-completed-count">{completedCount}</div>
            <p className="text-xs text-muted-foreground">Successfully sent</p>
          </CardContent>
        </Card>
      </div>

      <Card data-testid="card-campaigns-list">
        <CardHeader>
          <CardTitle>Campaign History</CardTitle>
          <CardDescription>All your WhatsApp marketing campaigns</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8 text-muted-foreground">Loading campaigns...</div>
          ) : campaigns.length === 0 ? (
            <div className="text-center py-8">
              <Megaphone className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
              <p className="text-muted-foreground mb-4">No campaigns yet. Create your first WhatsApp marketing campaign.</p>
              <Button onClick={() => setIsCreateOpen(true)} data-testid="button-create-empty">
                <Plus className="w-4 h-4 mr-2" />
                Create Campaign
              </Button>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Campaign Name</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Sent</TableHead>
                  <TableHead>Delivered</TableHead>
                  <TableHead>Failed</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {campaigns.map((campaign: any) => (
                  <TableRow key={campaign.id} data-testid={`row-campaign-${campaign.id}`}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <SiWhatsapp className="w-4 h-4 text-green-500" />
                        <span className="font-medium" data-testid={`text-campaign-name-${campaign.id}`}>{campaign.name}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge 
                        variant={
                          campaign.status === "completed" ? "default" : 
                          campaign.status === "sending" || campaign.status === "scheduled" ? "secondary" :
                          campaign.status === "failed" ? "destructive" : "outline"
                        }
                        className="flex items-center gap-1 w-fit"
                        data-testid={`badge-status-${campaign.id}`}
                      >
                        {getStatusIcon(campaign.status)}
                        {campaign.status}
                      </Badge>
                    </TableCell>
                    <TableCell data-testid={`text-sent-${campaign.id}`}>{campaign.sentCount || 0}</TableCell>
                    <TableCell data-testid={`text-delivered-${campaign.id}`}>{campaign.deliveredCount || 0}</TableCell>
                    <TableCell data-testid={`text-failed-${campaign.id}`}>{campaign.failedCount || 0}</TableCell>
                    <TableCell className="text-muted-foreground" data-testid={`text-created-${campaign.id}`}>
                      {new Date(campaign.createdAt).toLocaleDateString()}
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        {campaign.status === "draft" && (
                          <Button 
                            size="sm" 
                            onClick={() => updateStatusMutation.mutate({ id: campaign.id, status: "sending" })}
                            disabled={updateStatusMutation.isPending}
                            data-testid={`button-send-${campaign.id}`}
                          >
                            <Send className="w-3 h-3 mr-1" />
                            Send
                          </Button>
                        )}
                        {campaign.status === "sending" && (
                          <Button 
                            size="sm" 
                            variant="outline"
                            onClick={() => updateStatusMutation.mutate({ id: campaign.id, status: "paused" })}
                            disabled={updateStatusMutation.isPending}
                            data-testid={`button-pause-${campaign.id}`}
                          >
                            <Pause className="w-3 h-3 mr-1" />
                            Pause
                          </Button>
                        )}
                        {campaign.status === "paused" && (
                          <Button 
                            size="sm"
                            onClick={() => updateStatusMutation.mutate({ id: campaign.id, status: "sending" })}
                            disabled={updateStatusMutation.isPending}
                            data-testid={`button-resume-${campaign.id}`}
                          >
                            <Send className="w-3 h-3 mr-1" />
                            Resume
                          </Button>
                        )}
                      </div>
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
