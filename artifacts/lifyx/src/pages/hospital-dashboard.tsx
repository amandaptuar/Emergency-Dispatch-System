import { useState, useEffect, useRef } from "react";
import { useAuth } from "@/hooks/use-auth";
import {
  useGetEmergencyStats,
  getGetEmergencyStatsQueryKey,
  useListHospitalCases,
  getListHospitalCasesQueryKey,
  useGetUser,
  getGetUserQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Activity, LogOut, Heart, User, Droplet, MapPin, Building2, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

function HeartRateBadge({ hr }: { hr?: number | null }) {
  if (!hr) return <span className="text-xs text-muted-foreground font-mono">No data</span>;
  const color = hr > 120 ? "text-destructive bg-destructive/20 border-destructive" : hr > 80 ? "text-orange-400 bg-orange-950/30 border-orange-400" : "text-green-400 bg-green-950/30 border-green-400";
  return (
    <span className={`inline-flex items-center gap-1 text-xs font-mono font-bold px-2 py-1 border ${color}`}>
      <Heart className="h-3 w-3" />
      {hr} BPM
    </span>
  );
}

function StatusBadge({ status }: { status: string }) {
  const styles = {
    active: "border-primary text-primary bg-primary/10",
    assigned: "border-yellow-400 text-yellow-400 bg-yellow-950/20",
    resolved: "border-green-500 text-green-400 bg-green-950/20",
  }[status] ?? "border-border text-muted-foreground";
  return <span className={`text-xs font-mono font-bold px-2 py-1 border uppercase ${styles}`}>{status}</span>;
}

function PatientLookup() {
  const [searchId, setSearchId] = useState("");
  const [lookupId, setLookupId] = useState("");
  const { data: patient } = useGetUser(lookupId, {
    query: { enabled: !!lookupId, queryKey: getGetUserQueryKey(lookupId) },
  });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setLookupId(searchId.trim());
  };

  return (
    <div className="bg-secondary border border-border p-4">
      <p className="text-xs uppercase tracking-widest font-bold text-muted-foreground mb-3">Patient Lookup by Medical ID</p>
      <form onSubmit={handleSearch} className="flex gap-2 mb-4">
        <Input
          placeholder="MED-XXXXXX-XXXX"
          value={searchId}
          onChange={(e) => setSearchId(e.target.value.toUpperCase())}
          className="rounded-none border-2 bg-background font-mono uppercase flex-1"
        />
        <Button type="submit" className="rounded-none bg-primary hover:bg-primary/90 text-white px-4">
          <Search className="h-4 w-4" />
        </Button>
      </form>

      {lookupId && !patient && (
        <p className="text-sm text-muted-foreground">No patient found with ID: {lookupId}</p>
      )}

      {patient && (
        <div className="border border-primary/30 p-4 bg-background/50">
          <div className="flex items-center gap-2 mb-3">
            <User className="h-4 w-4 text-primary" />
            <span className="font-bold text-lg">{patient.name}</span>
          </div>
          <div className="grid grid-cols-2 gap-2 text-sm">
            <div><span className="text-muted-foreground">Medical ID:</span> <span className="font-mono text-primary">{patient.medicalId}</span></div>
            <div><span className="text-muted-foreground">Mobile:</span> <span className="font-mono">{patient.mobileNumber}</span></div>
            {patient.bloodType && <div><span className="text-muted-foreground">Blood:</span> <span className="font-mono font-bold text-destructive">{patient.bloodType}</span></div>}
            {patient.allergies && <div><span className="text-muted-foreground">Allergies:</span> {patient.allergies}</div>}
            {patient.medicalConditions && <div className="col-span-2"><span className="text-muted-foreground">Conditions:</span> {patient.medicalConditions}</div>}
            {patient.emergencyContact && <div className="col-span-2"><span className="text-muted-foreground">Emergency Contact:</span> {patient.emergencyContact} — {patient.emergencyContactPhone}</div>}
          </div>
        </div>
      )}
    </div>
  );
}

export default function HospitalDashboard() {
  const { hospital, logout } = useAuth();
  const queryClient = useQueryClient();
  const wsRef = useRef<WebSocket | null>(null);

  const { data: stats } = useGetEmergencyStats({
    query: { refetchInterval: 5000, queryKey: getGetEmergencyStatsQueryKey() },
  });

  const { data: cases = [], refetch } = useListHospitalCases({
    query: { refetchInterval: 5000, queryKey: getListHospitalCasesQueryKey() },
  });

  useEffect(() => {
    const wsUrl = `${window.location.protocol === "https:" ? "wss:" : "ws:"}//${window.location.host}/ws`;
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;
    ws.onmessage = () => {
      queryClient.invalidateQueries({ queryKey: getListHospitalCasesQueryKey() });
      queryClient.invalidateQueries({ queryKey: getGetEmergencyStatsQueryKey() });
      refetch();
    };
    ws.onerror = () => {};
    return () => ws.close();
  }, [queryClient, refetch]);

  if (!hospital) return null;

  const activeCases = cases.filter(c => c.status === "active");
  const assignedCases = cases.filter(c => c.status === "assigned");
  const resolvedCases = cases.filter(c => c.status === "resolved");

  return (
    <div className="min-h-[100dvh] bg-background text-foreground flex flex-col">
      <div className="p-4 border-b border-border flex items-center justify-between sticky top-0 bg-background z-10">
        <div className="flex items-center gap-3">
          <Activity className="h-5 w-5 text-primary" />
          <div>
            <span className="font-black uppercase tracking-widest text-sm block">LIFYX // Hospital</span>
            <span className="text-xs text-muted-foreground font-mono flex items-center gap-1">
              <Building2 className="h-3 w-3" />
              {hospital.name}
            </span>
          </div>
        </div>
        <button onClick={logout} className="text-muted-foreground hover:text-foreground transition-colors">
          <LogOut className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 p-4 md:p-6 max-w-5xl mx-auto w-full space-y-6">
        {stats && (
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            {[
              { label: "Active", value: stats.totalActive, color: "text-primary border-primary" },
              { label: "Assigned", value: stats.totalAssigned, color: "text-yellow-400 border-yellow-400" },
              { label: "Resolved", value: stats.totalResolved, color: "text-green-400 border-green-400" },
              { label: "Today", value: stats.totalToday, color: "text-foreground border-border" },
              { label: "Avg HR", value: stats.averageHeartRate ? `${stats.averageHeartRate} BPM` : "—", color: "text-muted-foreground border-border" },
            ].map((stat) => (
              <div key={stat.label} className={`bg-secondary border ${stat.color} p-4 text-center`}>
                <p className={`text-2xl font-black font-mono ${stat.color.split(" ")[0]}`}>{stat.value}</p>
                <p className="text-xs text-muted-foreground uppercase tracking-widest mt-1">{stat.label}</p>
              </div>
            ))}
          </div>
        )}

        <PatientLookup />

        <div>
          <h2 className="text-xl font-black uppercase tracking-wider mb-4">Incoming Cases</h2>
          <div className="space-y-3">
            {cases.length === 0 ? (
              <div className="text-center py-12 border border-border">
                <Building2 className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
                <p className="text-muted-foreground uppercase tracking-wider">No cases yet</p>
                <p className="text-xs text-muted-foreground mt-1">Auto-refreshing every 5 seconds</p>
              </div>
            ) : (
              [...activeCases, ...assignedCases, ...resolvedCases].map((c) => (
                <div key={c.id} className="border border-border bg-secondary/20 p-4">
                  <div className="flex items-start justify-between gap-4 mb-3">
                    <div className="flex items-center gap-2">
                      <User className="h-4 w-4 text-muted-foreground" />
                      <span className="font-bold">{c.userName ?? "Unknown"}</span>
                    </div>
                    <div className="flex items-center gap-2 flex-wrap justify-end">
                      <HeartRateBadge hr={c.heartRate} />
                      <StatusBadge status={c.status} />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs">
                    <div>
                      <span className="text-muted-foreground">Medical ID:</span>
                      <p className="font-mono text-primary font-bold">{c.medicalId ?? "—"}</p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Mobile:</span>
                      <p className="font-mono">{c.userMobile ?? "—"}</p>
                    </div>
                    {c.bloodType && (
                      <div>
                        <span className="text-muted-foreground">Blood:</span>
                        <p className="font-mono font-bold text-destructive flex items-center gap-1">
                          <Droplet className="h-3 w-3" />{c.bloodType}
                        </p>
                      </div>
                    )}
                    {c.allergies && (
                      <div>
                        <span className="text-muted-foreground">Allergies:</span>
                        <p>{c.allergies}</p>
                      </div>
                    )}
                    {c.medicalConditions && (
                      <div className="col-span-2">
                        <span className="text-muted-foreground">Conditions:</span>
                        <p>{c.medicalConditions}</p>
                      </div>
                    )}
                    {c.ambulanceName && (
                      <div className="col-span-2">
                        <span className="text-muted-foreground">Ambulance:</span>
                        <p className="font-mono">{c.ambulanceName}</p>
                      </div>
                    )}
                    {c.latitude && c.longitude && (
                      <div className="col-span-2">
                        <span className="text-muted-foreground flex items-center gap-1"><MapPin className="h-3 w-3" />Location:</span>
                        <a
                          href={`https://www.google.com/maps?q=${c.latitude},${c.longitude}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-mono text-primary hover:underline"
                        >
                          {c.latitude.toFixed(5)}, {c.longitude.toFixed(5)}
                        </a>
                      </div>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground font-mono mt-2">
                    Case: {c.id.slice(0, 8)} // {new Date(c.createdAt).toLocaleString()}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
