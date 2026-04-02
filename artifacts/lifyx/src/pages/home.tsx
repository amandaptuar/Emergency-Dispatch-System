import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Activity } from "lucide-react";

export default function Home() {
  return (
    <div className="min-h-[100dvh] w-full flex flex-col items-center justify-center bg-background text-foreground relative overflow-hidden">
      <div className="absolute inset-0 pointer-events-none opacity-20" style={{ backgroundImage: 'url("data:image/svg+xml,%3Csvg width=\'60\' height=\'60\' viewBox=\'0 0 60 60\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cg fill=\'none\' fill-rule=\'evenodd\'%3E%3Cg fill=\'%23ffffff\' fill-opacity=\'1\'%3E%3Cpath d=\'M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z\'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")' }}></div>
      <div className="z-10 text-center max-w-2xl px-6">
        <div className="flex items-center justify-center mb-8">
          <Activity className="h-16 w-16 text-primary mr-4" />
          <h1 className="text-6xl font-black tracking-tight uppercase">LIFYX</h1>
        </div>
        <p className="text-xl md:text-2xl text-muted-foreground font-medium mb-12 uppercase tracking-widest">
          Emergency Response Protocol
        </p>
        <Link href="/role">
          <Button size="lg" className="w-full md:w-auto h-16 px-12 text-xl font-bold uppercase tracking-wider bg-primary hover:bg-primary/90 text-white rounded-none border-b-4 border-r-4 border-red-950 active:border-0 active:translate-y-1 active:translate-x-1 transition-all">
            Initiate System
          </Button>
        </Link>
      </div>
      <div className="absolute bottom-8 text-muted-foreground text-xs uppercase tracking-widest font-mono">
        System Active // Status: Normal
      </div>
    </div>
  );
}
