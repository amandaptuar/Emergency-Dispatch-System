import { Link } from "wouter";
import { Card } from "@/components/ui/card";
import { User, Ambulance, Building2 } from "lucide-react";

export default function RoleSelect() {
  return (
    <div className="min-h-[100dvh] w-full flex flex-col items-center justify-center bg-background p-6">
      <div className="max-w-4xl w-full">
        <h1 className="text-3xl font-black uppercase tracking-widest text-center mb-12">Select Access Level</h1>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Link href="/login">
            <Card className="p-8 flex flex-col items-center justify-center gap-6 cursor-pointer hover:border-primary transition-colors bg-secondary/50 rounded-none border-2 border-border hover:bg-secondary">
              <User className="h-16 w-16 text-white" />
              <h2 className="text-xl font-bold uppercase tracking-wider text-white">Public User</h2>
              <p className="text-sm text-muted-foreground text-center uppercase">Emergency SOS & Medical ID</p>
            </Card>
          </Link>

          <Link href="/ambulance/login">
            <Card className="p-8 flex flex-col items-center justify-center gap-6 cursor-pointer hover:border-primary transition-colors bg-secondary/50 rounded-none border-2 border-border hover:bg-secondary">
              <Ambulance className="h-16 w-16 text-white" />
              <h2 className="text-xl font-bold uppercase tracking-wider text-white">Ambulance</h2>
              <p className="text-sm text-muted-foreground text-center uppercase">Dispatch & Navigation</p>
            </Card>
          </Link>

          <Link href="/hospital/login">
            <Card className="p-8 flex flex-col items-center justify-center gap-6 cursor-pointer hover:border-primary transition-colors bg-secondary/50 rounded-none border-2 border-border hover:bg-secondary">
              <Building2 className="h-16 w-16 text-white" />
              <h2 className="text-xl font-bold uppercase tracking-wider text-white">Hospital</h2>
              <p className="text-sm text-muted-foreground text-center uppercase">Incoming Cases & Admin</p>
            </Card>
          </Link>
        </div>
      </div>
    </div>
  );
}
