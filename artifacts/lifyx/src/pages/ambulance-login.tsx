import { useState } from "react";
import { useLocation } from "wouter";
import { useLoginAmbulance, useCreateAmbulance } from "@workspace/api-client-react";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Activity, ArrowLeft, Ambulance } from "lucide-react";
import { Link } from "wouter";

export default function AmbulanceLogin() {
  const [, setLocation] = useLocation();
  const { loginAmbulance } = useAuth();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [mobile, setMobile] = useState("");
  const [driverName, setDriverName] = useState("");
  const [vehicleNumber, setVehicleNumber] = useState("");
  const [error, setError] = useState("");

  const loginMutation = useLoginAmbulance({
    mutation: {
      onSuccess: (data) => {
        loginAmbulance(data, `ambulance-${data.id}`);
        setLocation("/ambulance/dashboard");
      },
      onError: () => {
        setError("Ambulance not found. Please register your vehicle.");
        setMode("register");
      },
    },
  });

  const registerMutation = useCreateAmbulance({
    mutation: {
      onSuccess: (data) => {
        loginAmbulance(data, `ambulance-${data.id}`);
        setLocation("/ambulance/dashboard");
      },
      onError: () => setError("Registration failed. Try again."),
    },
  });

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    loginMutation.mutate({ data: { mobileNumber: mobile } });
  };

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    registerMutation.mutate({ data: { mobileNumber: mobile, driverName, vehicleNumber } });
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
          <span className="font-black uppercase tracking-widest text-sm">LIFYX // Ambulance</span>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-md">
          <div className="flex items-center gap-3 mb-8">
            <Ambulance className="h-8 w-8 text-primary" />
            <div>
              <h1 className="text-3xl font-black uppercase tracking-wider">Driver Access</h1>
              <p className="text-muted-foreground text-sm uppercase tracking-wide">Ambulance Dispatch System</p>
            </div>
          </div>

          {error && (
            <div className="mb-4 p-3 bg-destructive/20 border border-destructive text-destructive text-sm rounded">
              {error}
            </div>
          )}

          <div className="mb-4 p-3 bg-secondary border border-border text-xs text-muted-foreground">
            <span className="font-bold text-foreground">Demo drivers:</span> +919876543210 (Arjun Mehta), +919876543211 (Priya Sharma)
          </div>

          {mode === "login" ? (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="text-xs uppercase tracking-widest text-muted-foreground font-bold block mb-2">Driver Mobile Number</label>
                <Input
                  type="tel"
                  placeholder="+91 9876543210"
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  className="rounded-none border-2 bg-secondary h-12 text-lg font-mono"
                  required
                />
              </div>
              <Button
                type="submit"
                className="w-full h-12 rounded-none font-bold uppercase tracking-wider bg-primary hover:bg-primary/90 text-white"
                disabled={loginMutation.isPending}
              >
                {loginMutation.isPending ? "Verifying..." : "Access Dispatch"}
              </Button>
              <button
                type="button"
                onClick={() => { setMode("register"); setError(""); }}
                className="w-full text-center text-sm text-muted-foreground hover:text-foreground transition-colors py-2 uppercase tracking-wide"
              >
                Register new ambulance
              </button>
            </form>
          ) : (
            <form onSubmit={handleRegister} className="space-y-4">
              <div>
                <label className="text-xs uppercase tracking-widest text-muted-foreground font-bold block mb-2">Mobile Number *</label>
                <Input
                  type="tel"
                  placeholder="+91 9876543210"
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  className="rounded-none border-2 bg-secondary h-12 font-mono"
                  required
                />
              </div>
              <div>
                <label className="text-xs uppercase tracking-widest text-muted-foreground font-bold block mb-2">Driver Name *</label>
                <Input
                  placeholder="John Doe"
                  value={driverName}
                  onChange={(e) => setDriverName(e.target.value)}
                  className="rounded-none border-2 bg-secondary h-12"
                  required
                />
              </div>
              <div>
                <label className="text-xs uppercase tracking-widest text-muted-foreground font-bold block mb-2">Vehicle Number *</label>
                <Input
                  placeholder="AMB-004"
                  value={vehicleNumber}
                  onChange={(e) => setVehicleNumber(e.target.value)}
                  className="rounded-none border-2 bg-secondary h-12 font-mono"
                  required
                />
              </div>
              <Button
                type="submit"
                className="w-full h-12 rounded-none font-bold uppercase tracking-wider bg-primary hover:bg-primary/90 text-white"
                disabled={registerMutation.isPending}
              >
                {registerMutation.isPending ? "Registering..." : "Register & Continue"}
              </Button>
              <button
                type="button"
                onClick={() => { setMode("login"); setError(""); }}
                className="w-full text-center text-sm text-muted-foreground hover:text-foreground transition-colors py-2 uppercase tracking-wide"
              >
                Already registered? Login
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
