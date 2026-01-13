import { useState } from "react";
import { useLogin } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Loader2, MessageSquare, Zap, Shield, BarChart3, Star } from "lucide-react";
import { SiWhatsapp, SiFacebook, SiInstagram, SiShopify } from "react-icons/si";

export default function LoginPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const { mutate: login, isPending } = useLogin();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    login({ username, password });
  };

  const features = [
    { icon: MessageSquare, title: "Unified Inbox", desc: "All channels in one place" },
    { icon: Zap, title: "AI Automation", desc: "24/7 intelligent responses" },
    { icon: BarChart3, title: "Analytics", desc: "Real-time insights" },
    { icon: Shield, title: "Enterprise Security", desc: "Bank-grade protection" },
  ];

  return (
    <div className="min-h-screen flex" data-testid="page-login">
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-primary via-primary/90 to-primary/80 p-12 flex-col justify-between relative overflow-hidden">
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmZmZmYiIGZpbGwtb3BhY2l0eT0iMC4wNSI+PGNpcmNsZSBjeD0iMzAiIGN5PSIzMCIgcj0iNCIvPjwvZz48L2c+PC9zdmc+')] opacity-50"></div>
        
        <div className="relative z-10">
          <h1 className="text-3xl font-bold text-white font-display tracking-tight">
            Nexus<span className="text-accent">Commerce</span>
          </h1>
          <p className="text-white/80 mt-2">Conversational Commerce Platform</p>
        </div>

        <div className="relative z-10 space-y-8">
          <div>
            <h2 className="text-4xl font-bold text-white font-display leading-tight">
              Built-in AI agents that work for you 24/7
            </h2>
            <p className="text-white/80 mt-4 text-lg">
              It's easy to see why many businesses are moving into conversational commerce.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            {features.map((f, i) => (
              <div key={i} className="bg-white/10 backdrop-blur-sm rounded-xl p-4 border border-white/20">
                <f.icon className="w-8 h-8 text-accent mb-3" />
                <h3 className="font-semibold text-white">{f.title}</h3>
                <p className="text-white/70 text-sm mt-1">{f.desc}</p>
              </div>
            ))}
          </div>

          <div className="flex items-center gap-6 pt-4">
            <div className="flex items-center gap-2 text-white/80">
              <SiWhatsapp className="w-5 h-5" />
              <span className="text-sm">WhatsApp</span>
            </div>
            <div className="flex items-center gap-2 text-white/80">
              <SiFacebook className="w-5 h-5" />
              <span className="text-sm">Facebook</span>
            </div>
            <div className="flex items-center gap-2 text-white/80">
              <SiInstagram className="w-5 h-5" />
              <span className="text-sm">Instagram</span>
            </div>
            <div className="flex items-center gap-2 text-white/80">
              <SiShopify className="w-5 h-5" />
              <span className="text-sm">Shopify</span>
            </div>
          </div>
        </div>

        <div className="relative z-10">
          <Card className="bg-white/10 backdrop-blur-sm border-white/20 text-white">
            <CardContent className="p-6">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-full bg-accent flex items-center justify-center text-primary font-bold text-lg">
                  S
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-1 mb-2">
                    {[1,2,3,4,5].map(i => <Star key={i} className="w-4 h-4 fill-accent text-accent" />)}
                  </div>
                  <p className="text-white/90 text-sm italic">
                    "15% month-over-month sales increased. The team support is commendable."
                  </p>
                  <p className="text-white/60 text-xs mt-2">— CEO, Enterprise Customer</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center p-8 bg-background">
        <div className="w-full max-w-md animate-enter">
          <div className="lg:hidden text-center mb-8">
            <h1 className="text-3xl font-bold font-display text-primary tracking-tight">
              Nexus<span className="text-foreground">Commerce</span>
            </h1>
            <p className="text-muted-foreground mt-2">Conversational Commerce Platform</p>
          </div>

          <div className="mb-8">
            <h2 className="text-2xl font-bold font-display" data-testid="text-login-title">Welcome back</h2>
            <p className="text-muted-foreground mt-1">Sign in to your account to continue</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">Username</label>
              <Input
                type="text"
                placeholder="Enter your username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="h-12 bg-secondary/50 border-border/50 focus:border-primary"
                data-testid="input-username"
              />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium text-foreground">Password</label>
                <button type="button" className="text-xs text-primary hover:underline">
                  Forgot password?
                </button>
              </div>
              <Input
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="h-12 bg-secondary/50 border-border/50 focus:border-primary"
                data-testid="input-password"
              />
            </div>
            <Button 
              type="submit" 
              className="w-full h-12 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-base shadow-lg shadow-primary/20"
              disabled={isPending}
              data-testid="button-login"
            >
              {isPending ? (
                <>
                  <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                  Signing in...
                </>
              ) : (
                "Sign In"
              )}
            </Button>
          </form>
          
          <div className="mt-8 pt-6 border-t border-border/50">
            <div className="flex items-center justify-center gap-4 text-muted-foreground">
              <div className="flex items-center gap-1 text-xs">
                <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                <span>4.7/5 Rating</span>
              </div>
              <div className="w-px h-4 bg-border"></div>
              <div className="text-xs">Trusted by 500+ brands</div>
              <div className="w-px h-4 bg-border"></div>
              <div className="text-xs">Enterprise-grade</div>
            </div>
          </div>

          <div className="mt-6 text-center text-xs text-muted-foreground">
            <p>Secured access. All sessions are monitored and logged.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
