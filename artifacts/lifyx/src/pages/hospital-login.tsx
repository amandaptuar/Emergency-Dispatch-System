import { useState } from "react";
import { useLocation } from "wouter";
import { useLoginHospital } from "@workspace/api-client-react";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Activity, ArrowLeft, Building2 } from "lucide-react";
import { Link } from "wouter";

export default function HospitalLogin() {
  const [, setLocation] = useLocation();
  const { loginHospital } = useAuth();
  const [code, setCode] = useState("");
  const [error, setError] = useState("");

  const loginMutation = useLoginHospital({
    mutation: {
      onSuccess: (data) => {
        loginHospital(data, `hospital-${data.id}`);
        setLocation("/hospital/dashboard");
      },
      onError: () => {
        setError("Invalid hospital code. Try HOSPITAL001 or HOSPITAL002.");
      },
    },
  });

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    loginMutation.mutate({ data: { code } });
  };

  return (
    <div className="min-h-[100dvh] w-full flex flex-col bg-background text-foreground">
      <div className="p-6 border-b border-border flex items-center gap-4">
        <Link href="/role">
          <button className="text-muted-foreground hover:text-foreground transition-colors">
            <ArrowLeft className="h-5 w-5" />
          </button>
        </Link>
        <div className="flex items-center gap-2">
          <Activity className="h-5 w-5 text-primary" />
          <span className="font-black uppercase tracking-widest text-sm">LIFYX // Hospital</span>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-md">
          <div className="flex items-center gap-3 mb-8">
            <Building2 className="h-8 w-8 text-primary" />
            <div>
              <h1 className="text-3xl font-black uppercase tracking-wider">Admin Access</h1>
              <p className="text-muted-foreground text-sm uppercase tracking-wide">Hospital Command Center</p>
            </div>
          </div>

          <div className="mb-4 p-3 bg-secondary border border-border text-xs text-muted-foreground">
            <span className="font-bold text-foreground">Demo codes:</span> HOSPITAL001 (City General), HOSPITAL002 (Metro Medical)
          </div>

          {error && (
            <div className="mb-4 p-3 bg-destructive/20 border border-destructive text-destructive text-sm rounded">
              {error}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="text-xs uppercase tracking-widest text-muted-foreground font-bold block mb-2">Hospital Access Code</label>
              <Input
                placeholder="HOSPITAL001"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                className="rounded-none border-2 bg-secondary h-12 text-lg font-mono uppercase"
                required
              />
            </div>
            <Button
              type="submit"
              className="w-full h-12 rounded-none font-bold uppercase tracking-wider bg-primary hover:bg-primary/90 text-white"
              disabled={loginMutation.isPending}
            >
              {loginMutation.isPending ? "Verifying..." : "Access Command Center"}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
