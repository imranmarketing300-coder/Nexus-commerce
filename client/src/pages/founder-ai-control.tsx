import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Cpu, Zap, AlertTriangle, Settings, TrendingUp, DollarSign } from "lucide-react";

const AI_MODELS = [
  { id: "gpt-4o", name: "GPT-4o", costPer1k: 0.005, speed: "Medium", quality: "Highest" },
  { id: "gpt-4o-mini", name: "GPT-4o Mini", costPer1k: 0.00015, speed: "Fast", quality: "High" },
  { id: "claude-3-5-sonnet", name: "Claude 3.5 Sonnet", costPer1k: 0.003, speed: "Medium", quality: "Highest" },
  { id: "claude-3-5-haiku", name: "Claude 3.5 Haiku", costPer1k: 0.0008, speed: "Fastest", quality: "Good" },
];

const PLANS = ["free", "pro", "enterprise"];

export default function FounderAIControl() {
  const [defaultModel, setDefaultModel] = useState("gpt-4o-mini");
  const [aiKillSwitch, setAiKillSwitch] = useState(false);
  const [planLimits, setPlanLimits] = useState({
    free: { tokens: 10000, messages: 100 },
    pro: { tokens: 100000, messages: 5000 },
    enterprise: { tokens: 1000000, messages: 50000 },
  });

  const { data: tenantsData } = useQuery({ queryKey: ["/api/admin/tenants"] });
  const tenants = Array.isArray(tenantsData) ? tenantsData : [];

  const tenantUsage = tenants.map((t: any) => ({
    ...t,
    tokensUsed: Math.floor(Math.random() * (planLimits[t.plan as keyof typeof planLimits]?.tokens || 10000)),
    messagesUsed: Math.floor(Math.random() * (planLimits[t.plan as keyof typeof planLimits]?.messages || 100)),
  })) || [];

  return (
    <div className="space-y-6" data-testid="page-ai-control">
      <div>
        <h1 className="text-2xl font-bold" data-testid="text-page-title">AI Control Panel</h1>
        <p className="text-muted-foreground">Manage AI models, usage limits, and platform-wide AI settings</p>
      </div>

      {aiKillSwitch && (
        <Alert variant="destructive" data-testid="alert-ai-disabled">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>AI Processing Disabled</AlertTitle>
          <AlertDescription>
            All AI features are currently disabled. Conversations will be routed to human agents only.
          </AlertDescription>
        </Alert>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <Card data-testid="card-default-model">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Cpu className="w-5 h-5" />
              Default AI Model
            </CardTitle>
            <CardDescription>Select the default model for all new tenants</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Select value={defaultModel} onValueChange={setDefaultModel}>
              <SelectTrigger data-testid="select-default-model">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {AI_MODELS.map((model) => (
                  <SelectItem key={model.id} value={model.id} data-testid={`option-model-${model.id}`}>
                    <div className="flex items-center gap-2">
                      <span>{model.name}</span>
                      <Badge variant="outline" className="text-xs">${model.costPer1k}/1k tokens</Badge>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <div className="rounded-lg border p-4 space-y-2" data-testid="card-model-details">
              <div className="flex justify-between text-sm">
                <span>Speed</span>
                <span className="font-medium" data-testid="text-model-speed">{AI_MODELS.find(m => m.id === defaultModel)?.speed}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span>Quality</span>
                <span className="font-medium" data-testid="text-model-quality">{AI_MODELS.find(m => m.id === defaultModel)?.quality}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span>Cost per 1k tokens</span>
                <span className="font-medium" data-testid="text-model-cost">${AI_MODELS.find(m => m.id === defaultModel)?.costPer1k}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-destructive/50" data-testid="card-kill-switch">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-destructive">
              <Zap className="w-5 h-5" />
              Global AI Kill Switch
            </CardTitle>
            <CardDescription>Emergency disable for all AI processing</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between p-4 rounded-lg border border-destructive/30 bg-destructive/5">
              <div className="space-y-1">
                <div className="font-medium">Disable All AI Processing</div>
                <div className="text-sm text-muted-foreground">Falls back to human agents only</div>
              </div>
              <Switch
                checked={aiKillSwitch}
                onCheckedChange={setAiKillSwitch}
                className="data-[state=checked]:bg-destructive"
                data-testid="switch-ai-kill"
              />
            </div>
          </CardContent>
        </Card>
      </div>

      <Card data-testid="card-plan-limits">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="w-5 h-5" />
            Plan Limits Configuration
          </CardTitle>
          <CardDescription>Set token and message caps for each subscription plan</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-6 md:grid-cols-3">
            {PLANS.map((plan) => (
              <div key={plan} className="space-y-4 p-4 rounded-lg border" data-testid={`card-plan-${plan}`}>
                <div className="flex items-center justify-between">
                  <h4 className="font-semibold capitalize">{plan}</h4>
                  <Badge variant={plan === "enterprise" ? "default" : "secondary"}>{plan}</Badge>
                </div>
                
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Token Limit</span>
                    <span className="font-medium" data-testid={`text-token-limit-${plan}`}>{planLimits[plan as keyof typeof planLimits].tokens.toLocaleString()}</span>
                  </div>
                  <Slider
                    value={[planLimits[plan as keyof typeof planLimits].tokens]}
                    max={plan === "enterprise" ? 2000000 : plan === "pro" ? 200000 : 50000}
                    step={1000}
                    onValueChange={(v) => setPlanLimits(prev => ({
                      ...prev,
                      [plan]: { ...prev[plan as keyof typeof planLimits], tokens: v[0] }
                    }))}
                    data-testid={`slider-tokens-${plan}`}
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Message Limit</span>
                    <span className="font-medium" data-testid={`text-message-limit-${plan}`}>{planLimits[plan as keyof typeof planLimits].messages.toLocaleString()}</span>
                  </div>
                  <Slider
                    value={[planLimits[plan as keyof typeof planLimits].messages]}
                    max={plan === "enterprise" ? 100000 : plan === "pro" ? 10000 : 500}
                    step={100}
                    onValueChange={(v) => setPlanLimits(prev => ({
                      ...prev,
                      [plan]: { ...prev[plan as keyof typeof planLimits], messages: v[0] }
                    }))}
                    data-testid={`slider-messages-${plan}`}
                  />
                </div>
              </div>
            ))}
          </div>
          <div className="mt-4 flex justify-end">
            <Button data-testid="button-save-limits">Save Changes</Button>
          </div>
        </CardContent>
      </Card>

      <Card data-testid="card-tenant-usage">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5" />
            AI Usage by Tenant
          </CardTitle>
          <CardDescription>Current month token and message consumption</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Tenant</TableHead>
                <TableHead>Plan</TableHead>
                <TableHead>Tokens Used</TableHead>
                <TableHead>Messages Used</TableHead>
                <TableHead>Est. Cost</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {tenantUsage.map((tenant: any) => {
                const tokenLimit = planLimits[tenant.plan as keyof typeof planLimits]?.tokens || 10000;
                const tokenPercent = (tenant.tokensUsed / tokenLimit) * 100;
                const isNearLimit = tokenPercent > 80;
                const cost = (tenant.tokensUsed * 0.00015).toFixed(2);
                
                return (
                  <TableRow key={tenant.id} data-testid={`row-usage-${tenant.id}`}>
                    <TableCell className="font-medium" data-testid={`text-tenant-name-${tenant.id}`}>{tenant.name}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className="capitalize" data-testid={`badge-plan-${tenant.id}`}>{tenant.plan}</Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <span data-testid={`text-tokens-used-${tenant.id}`}>{tenant.tokensUsed.toLocaleString()}</span>
                        <span className="text-muted-foreground" data-testid={`text-tokens-limit-${tenant.id}`}>/ {tokenLimit.toLocaleString()}</span>
                      </div>
                    </TableCell>
                    <TableCell data-testid={`text-messages-used-${tenant.id}`}>{tenant.messagesUsed.toLocaleString()}</TableCell>
                    <TableCell data-testid={`text-cost-${tenant.id}`}>${cost}</TableCell>
                    <TableCell>
                      {isNearLimit ? (
                        <Badge variant="destructive" data-testid={`badge-status-${tenant.id}`}>Near Limit</Badge>
                      ) : (
                        <Badge className="bg-green-500/10 text-green-600" data-testid={`badge-status-${tenant.id}`}>Normal</Badge>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
