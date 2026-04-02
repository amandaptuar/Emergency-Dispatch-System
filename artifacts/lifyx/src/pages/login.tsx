import { useState } from "react";
import { useLocation } from "wouter";
import { useLoginUser, useRegisterUser } from "@workspace/api-client-react";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Activity, ArrowLeft } from "lucide-react";
import { Link } from "wouter";

export default function PublicLogin() {
  const [, setLocation] = useLocation();
  const { loginUser } = useAuth();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [mobile, setMobile] = useState("");
  const [name, setName] = useState("");
  const [bloodType, setBloodType] = useState("");
  const [allergies, setAllergies] = useState("");
  const [medicalConditions, setMedicalConditions] = useState("");
  const [emergencyContact, setEmergencyContact] = useState("");
  const [emergencyContactPhone, setEmergencyContactPhone] = useState("");
  const [error, setError] = useState("");

  const loginMutation = useLoginUser({
    mutation: {
      onSuccess: (data) => {
        loginUser(data.user, data.token);
        setLocation("/dashboard");
      },
      onError: () => {
        setError("Mobile number not found. Please register.");
        setMode("register");
      },
    },
  });

  const registerMutation = useRegisterUser({
    mutation: {
      onSuccess: (data) => {
        loginUser(data.user, data.token);
        setLocation("/dashboard");
      },
      onError: () => {
        setError("Registration failed. Please try again.");
      },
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
    registerMutation.mutate({
      data: {
        mobileNumber: mobile,
        name,
        bloodType: bloodType || undefined,
        allergies: allergies || undefined,
        medicalConditions: medicalConditions || undefined,
        emergencyContact: emergencyContact || undefined,
        emergencyContactPhone: emergencyContactPhone || undefined,
      },
    });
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
          <span className="font-black uppercase tracking-widest text-sm">LIFYX</span>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-md">
          <div className="mb-8">
            <h1 className="text-3xl font-black uppercase tracking-wider mb-2">
              {mode === "login" ? "Public Access" : "Register"}
            </h1>
            <p className="text-muted-foreground text-sm uppercase tracking-wide">
              {mode === "login" ? "Enter your mobile number to continue" : "Create your emergency medical profile"}
            </p>
          </div>

          {error && (
            <div className="mb-4 p-3 bg-destructive/20 border border-destructive text-destructive text-sm rounded">
              {error}
            </div>
          )}

          {mode === "login" ? (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="text-xs uppercase tracking-widest text-muted-foreground font-bold block mb-2">Mobile Number</label>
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
                className="w-full h-12 rounded-none font-bold uppercase tracking-wider bg-primary hover:bg-primary/90 text-white border-b-4 border-r-4 border-red-950"
                disabled={loginMutation.isPending}
              >
                {loginMutation.isPending ? "Accessing..." : "Access System"}
              </Button>
              <button
                type="button"
                onClick={() => { setMode("register"); setError(""); }}
                className="w-full text-center text-sm text-muted-foreground hover:text-foreground transition-colors py-2 uppercase tracking-wide"
              >
                New user? Register here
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
                <label className="text-xs uppercase tracking-widest text-muted-foreground font-bold block mb-2">Full Name *</label>
                <Input
                  placeholder="John Doe"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="rounded-none border-2 bg-secondary h-12"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs uppercase tracking-widest text-muted-foreground font-bold block mb-2">Blood Type</label>
                  <Input
                    placeholder="O+"
                    value={bloodType}
                    onChange={(e) => setBloodType(e.target.value)}
                    className="rounded-none border-2 bg-secondary h-12 font-mono"
                  />
                </div>
                <div>
                  <label className="text-xs uppercase tracking-widest text-muted-foreground font-bold block mb-2">Allergies</label>
                  <Input
                    placeholder="None"
                    value={allergies}
                    onChange={(e) => setAllergies(e.target.value)}
                    className="rounded-none border-2 bg-secondary h-12"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs uppercase tracking-widest text-muted-foreground font-bold block mb-2">Medical Conditions</label>
                <Input
                  placeholder="Diabetes, Hypertension..."
                  value={medicalConditions}
                  onChange={(e) => setMedicalConditions(e.target.value)}
                  className="rounded-none border-2 bg-secondary h-12"
                />
              </div>
              <div className="border-t border-border pt-4">
                <p className="text-xs uppercase tracking-widest text-muted-foreground font-bold mb-3">Emergency Contact</p>
                <div className="grid grid-cols-2 gap-3">
                  <Input
                    placeholder="Contact Name"
                    value={emergencyContact}
                    onChange={(e) => setEmergencyContact(e.target.value)}
                    className="rounded-none border-2 bg-secondary h-12"
                  />
                  <Input
                    placeholder="Phone Number"
                    value={emergencyContactPhone}
                    onChange={(e) => setEmergencyContactPhone(e.target.value)}
                    className="rounded-none border-2 bg-secondary h-12 font-mono"
                  />
                </div>
              </div>
              <Button
                type="submit"
                className="w-full h-12 rounded-none font-bold uppercase tracking-wider bg-primary hover:bg-primary/90 text-white border-b-4 border-r-4 border-red-950"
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
