import { useAuth } from "@/hooks/use-auth";
import {
  useListEmergencies,
  getListEmergenciesQueryKey,
  useAssignAmbulanceToEmergency,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Activity, LogOut, MapPin, User, Droplet, Ambulance, Navigation, Heart } from "lucide-react";
import { useEffect, useRef } from "react";

export default function AmbulanceDashboard() {
  const { ambulance, logout } = useAuth();
  const queryClient = useQueryClient();
  const wsRef = useRef<WebSocket | null>(null);

  const { data: emergencies = [], refetch } = useListEmergencies(
    { status: "active" },
    { query: { refetchInterval: 5000, queryKey: getListEmergenciesQueryKey({ status: "active" }) } }
  );

  const assignMutation = useAssignAmbulanceToEmergency({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListEmergenciesQueryKey({ status: "active" }) });
      },
    },
  });

  useEffect(() => {
    const wsUrl = `${window.location.protocol === "https:" ? "wss:" : "ws:"}//${window.location.host}/ws`;
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;
    ws.onmessage = () => refetch();
    ws.onerror = () => {};
    return () => ws.close();
  }, [refetch]);

  const handleAccept = (emergencyId: string, lat: number | null, lng: number | null) => {
    if (!ambulance) return;
    assignMutation.mutate({
      ambulanceId: ambulance.id,
      data: { emergencyId },
    });
    if (lat && lng) {
      window.open(`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`, "_blank");
    }
  };

  if (!ambulance) return null;

  return (
    <div className="min-h-[100dvh] bg-background text-foreground flex flex-col">
      <div className="p-4 border-b border-border flex items-center justify-between sticky top-0 bg-background z-10">
        <div className="flex items-center gap-3">
          <Activity className="h-5 w-5 text-primary" />
          <div>
            <span className="font-black uppercase tracking-widest text-sm block">LIFYX // Dispatch</span>
            <span className="text-xs text-muted-foreground font-mono">{ambulance.driverName} — {ambulance.vehicleNumber}</span>
          </div>
        </div>
        <button onClick={logout} className="text-muted-foreground hover:text-foreground transition-colors">
          <LogOut className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 p-4 md:p-6 max-w-3xl mx-auto w-full">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-black uppercase tracking-wider">Active Emergencies</h1>
          <span className={`px-3 py-1 text-sm font-mono font-bold border ${emergencies.length > 0 ? "border-primary text-primary bg-primary/10" : "border-border text-muted-foreground"}`}>
            {emergencies.length} Active
          </span>
        </div>

        {emergencies.length === 0 ? (
          <div className="text-center py-20 border border-border">
            <Ambulance className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-muted-foreground uppercase tracking-wider font-bold">No Active Emergencies</p>
            <p className="text-sm text-muted-foreground mt-2">Auto-refreshing every 5 seconds</p>
          </div>
        ) : (
          <div className="space-y-4">
            {emergencies.map((emergency) => (
              <div key={emergency.id} className="border-2 border-primary bg-secondary/30 p-5 relative">
                <div className="absolute top-3 right-3 w-3 h-3 rounded-full bg-primary animate-pulse" />

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                  <div>
                    <div className="flex items-center gap-2 mb-3">
                      <User className="h-4 w-4 text-muted-foreground" />
                      <span className="font-bold text-lg">{emergency.userName ?? "Unknown Patient"}</span>
                    </div>
                    <p className="text-xs font-mono text-muted-foreground mb-1">Medical ID: {emergency.medicalId ?? "—"}</p>
                    <p className="text-xs text-muted-foreground font-mono">{emergency.userMobile}</p>
                  </div>
                  <div className="space-y-1">
                    {emergency.bloodType && (
                      <div className="flex items-center gap-2">
                        <Droplet className="h-3 w-3 text-destructive" />
                        <span className="text-sm font-mono text-destructive font-bold">Blood: {emergency.bloodType}</span>
                      </div>
                    )}
                    {emergency.allergies && <p className="text-xs text-muted-foreground">Allergies: {emergency.allergies}</p>}
                    {emergency.medicalConditions && <p className="text-xs text-muted-foreground">Conditions: {emergency.medicalConditions}</p>}
                    {emergency.heartRate && (
                      <div className="flex items-center gap-2">
                        <Heart className="h-3 w-3 text-primary" />
                        <span className="text-sm font-mono font-bold text-primary">{emergency.heartRate} BPM</span>
                      </div>
                    )}
                  </div>
                </div>

                {emergency.latitude && emergency.longitude && (
                  <div className="flex items-center gap-2 mb-4 text-xs text-muted-foreground font-mono">
                    <MapPin className="h-3 w-3" />
                    <span>{emergency.latitude.toFixed(5)}, {emergency.longitude.toFixed(5)}</span>
                  </div>
                )}

                <div className="flex gap-3 flex-wrap">
                  <Button
                    onClick={() => handleAccept(emergency.id, emergency.latitude ?? null, emergency.longitude ?? null)}
                    className="flex-1 rounded-none font-bold uppercase tracking-wider bg-primary hover:bg-primary/90 text-white h-12"
                    disabled={assignMutation.isPending}
                  >
                    <Navigation className="h-4 w-4 mr-2" />
                    Accept & Navigate
                  </Button>
                  {emergency.latitude && emergency.longitude && (
                    <a
                      href={`https://www.google.com/maps/dir/?api=1&destination=${emergency.latitude},${emergency.longitude}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 px-4 py-2 border border-border hover:border-primary text-muted-foreground hover:text-foreground transition-colors text-sm font-bold uppercase"
                    >
                      <MapPin className="h-4 w-4" />
                      Open Maps
                    </a>
                  )}
                </div>

                <p className="text-xs text-muted-foreground mt-3 font-mono">
                  Case: {emergency.id.slice(0, 8)} // {new Date(emergency.createdAt).toLocaleTimeString()}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
