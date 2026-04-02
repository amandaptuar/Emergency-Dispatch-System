import { useState, useEffect, useRef, useCallback } from "react";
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
import { Activity, LogOut, Heart, User, Droplet, MapPin, Building2, Search, Camera, Play, X, ZoomIn } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

const API_BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

interface MediaItem {
  id: string;
  fileType: "image" | "video";
  filePath: string;
  fileName: string;
  ambulanceName?: string | null;
  caption?: string | null;
  uploadedAt: string;
}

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

function MediaLightbox({ item, onClose }: { item: MediaItem; onClose: () => void }) {
  useEffect(() => {
    const handle = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", handle);
    return () => window.removeEventListener("keydown", handle);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div className="relative max-w-4xl w-full max-h-[90vh]" onClick={(e) => e.stopPropagation()}>
        <button
          onClick={onClose}
          className="absolute -top-10 right-0 text-white hover:text-primary transition-colors"
        >
          <X className="h-6 w-6" />
        </button>
        {item.fileType === "video" ? (
          <video src={item.filePath} controls autoPlay className="w-full max-h-[80vh] object-contain" />
        ) : (
          <img src={item.filePath} alt={item.caption ?? item.fileName} className="w-full max-h-[80vh] object-contain" />
        )}
        <div className="mt-2 text-white text-sm">
          {item.caption && <p className="font-semibold">{item.caption}</p>}
          <p className="text-white/60 text-xs font-mono">
            {item.ambulanceName ?? "Ambulance"} · {new Date(item.uploadedAt).toLocaleTimeString()}
          </p>
        </div>
      </div>
    </div>
  );
}

function CaseMediaGallery({ emergencyId }: { emergencyId: string }) {
  const [media, setMedia] = useState<MediaItem[]>([]);
  const [selected, setSelected] = useState<MediaItem | null>(null);
  const [newCount, setNewCount] = useState(0);
  const prevCount = useRef(0);

  const fetchMedia = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/api/emergencies/${emergencyId}/media`);
      if (res.ok) {
        const data: MediaItem[] = await res.json();
        if (data.length > prevCount.current) {
          setNewCount(data.length - prevCount.current);
          setTimeout(() => setNewCount(0), 5000);
        }
        prevCount.current = data.length;
        setMedia(data);
      }
    } catch {}
  }, [emergencyId]);

  useEffect(() => {
    fetchMedia();
  }, [fetchMedia]);

  if (media.length === 0) return null;

  return (
    <div className="mt-3 border-t border-border pt-3">
      <div className="flex items-center gap-2 mb-2">
        <Camera className="h-3 w-3 text-muted-foreground" />
        <p className="text-xs text-muted-foreground uppercase tracking-wider font-bold">Live Media from Ambulance</p>
        {newCount > 0 && (
          <span className="text-xs bg-primary text-white font-bold px-1.5 py-0.5 animate-pulse">
            +{newCount} NEW
          </span>
        )}
        <span className="text-xs font-mono text-muted-foreground ml-auto">{media.length} file{media.length !== 1 ? "s" : ""}</span>
      </div>

      <div className="grid grid-cols-4 md:grid-cols-6 gap-1.5">
        {media.map((m) => (
          <button
            key={m.id}
            onClick={() => setSelected(m)}
            className="relative group border border-border hover:border-primary transition-colors overflow-hidden"
          >
            {m.fileType === "video" ? (
              <div className="w-full h-16 bg-secondary flex items-center justify-center">
                <Play className="h-5 w-5 text-white" />
              </div>
            ) : (
              <img
                src={m.filePath}
                alt={m.caption ?? m.fileName}
                className="w-full h-16 object-cover"
              />
            )}
            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100">
              <ZoomIn className="h-4 w-4 text-white" />
            </div>
          </button>
        ))}
      </div>

      {selected && <MediaLightbox item={selected} onClose={() => setSelected(null)} />}
    </div>
  );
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
  const mediaRefreshers = useRef<Map<string, () => void>>(new Map());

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
    ws.onmessage = (evt) => {
      try {
        const msg = JSON.parse(evt.data as string);
        queryClient.invalidateQueries({ queryKey: getListHospitalCasesQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetEmergencyStatsQueryKey() });
        refetch();
        if (msg.type === "NEW_MEDIA") {
          const refresher = mediaRefreshers.current.get(msg.data?.emergencyId);
          if (refresher) refresher();
        }
      } catch {}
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

                  <CaseMediaGallery emergencyId={c.id} />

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
