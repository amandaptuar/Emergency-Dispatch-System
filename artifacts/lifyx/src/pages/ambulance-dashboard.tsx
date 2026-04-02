import { useAuth } from "@/hooks/use-auth";
import {
  useListEmergencies,
  getListEmergenciesQueryKey,
  useAssignAmbulanceToEmergency,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Activity, LogOut, MapPin, User, Droplet, Ambulance, Navigation, Heart, Camera, Video, Upload, X, CheckCircle2, ImageIcon } from "lucide-react";
import { useEffect, useRef, useState, useCallback } from "react";

const API_BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

interface MediaItem {
  id: string;
  fileType: "image" | "video";
  filePath: string;
  fileName: string;
  caption?: string | null;
  uploadedAt: string;
}

interface UploadState {
  file: File | null;
  preview: string | null;
  caption: string;
  uploading: boolean;
  done: boolean;
  error: string | null;
}

function MediaUploader({
  emergencyId,
  ambulanceId,
  ambulanceName,
}: {
  emergencyId: string;
  ambulanceId: string;
  ambulanceName: string;
}) {
  const [open, setOpen] = useState(false);
  const [media, setMedia] = useState<MediaItem[]>([]);
  const [state, setState] = useState<UploadState>({
    file: null,
    preview: null,
    caption: "",
    uploading: false,
    done: false,
    error: null,
  });
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchMedia = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/api/emergencies/${emergencyId}/media`);
      if (res.ok) setMedia(await res.json());
    } catch {}
  }, [emergencyId]);

  useEffect(() => {
    if (open) fetchMedia();
  }, [open, fetchMedia]);

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const preview = URL.createObjectURL(file);
    setState((s) => ({ ...s, file, preview, done: false, error: null }));
  };

  const handleUpload = async () => {
    if (!state.file) return;
    setState((s) => ({ ...s, uploading: true, error: null }));
    try {
      const fd = new FormData();
      fd.append("file", state.file);
      fd.append("ambulanceId", ambulanceId);
      fd.append("ambulanceName", ambulanceName);
      if (state.caption) fd.append("caption", state.caption);

      const res = await fetch(`${API_BASE}/api/emergencies/${emergencyId}/media`, {
        method: "POST",
        body: fd,
      });

      if (!res.ok) throw new Error("Upload failed");
      setState({ file: null, preview: null, caption: "", uploading: false, done: true, error: null });
      if (fileInputRef.current) fileInputRef.current.value = "";
      await fetchMedia();
    } catch (err) {
      setState((s) => ({ ...s, uploading: false, error: "Upload failed. Try again." }));
    }
  };

  const clearFile = () => {
    setState((s) => ({ ...s, file: null, preview: null, done: false, error: null }));
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  return (
    <div className="mt-3 border-t border-border pt-3">
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground hover:text-foreground transition-colors"
      >
        <Camera className="h-3 w-3" />
        {open ? "Hide" : "Send Live Photos/Videos to Hospital"}
        {media.length > 0 && (
          <span className="bg-primary/20 text-primary border border-primary px-1.5 py-0.5 font-mono">{media.length}</span>
        )}
      </button>

      {open && (
        <div className="mt-3 space-y-4">
          <div className="border border-dashed border-border bg-secondary/20 p-4">
            <p className="text-xs text-muted-foreground uppercase tracking-wider mb-3 font-bold">Upload Photo or Video</p>

            {!state.file && !state.done && (
              <div className="flex gap-2 flex-wrap">
                <button
                  onClick={() => {
                    if (fileInputRef.current) {
                      fileInputRef.current.accept = "image/*";
                      fileInputRef.current.capture = "environment";
                      fileInputRef.current.click();
                    }
                  }}
                  className="flex items-center gap-2 px-4 py-2 border border-border hover:border-primary text-sm font-bold uppercase transition-colors"
                >
                  <Camera className="h-4 w-4" />
                  Take Photo
                </button>
                <button
                  onClick={() => {
                    if (fileInputRef.current) {
                      fileInputRef.current.accept = "video/*";
                      fileInputRef.current.capture = "environment";
                      fileInputRef.current.click();
                    }
                  }}
                  className="flex items-center gap-2 px-4 py-2 border border-border hover:border-primary text-sm font-bold uppercase transition-colors"
                >
                  <Video className="h-4 w-4" />
                  Record Video
                </button>
                <button
                  onClick={() => {
                    if (fileInputRef.current) {
                      fileInputRef.current.accept = "image/*,video/*";
                      fileInputRef.current.removeAttribute("capture");
                      fileInputRef.current.click();
                    }
                  }}
                  className="flex items-center gap-2 px-4 py-2 border border-border hover:border-primary text-sm font-bold uppercase transition-colors"
                >
                  <ImageIcon className="h-4 w-4" />
                  Choose File
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  className="hidden"
                  onChange={handleFile}
                />
              </div>
            )}

            {state.done && (
              <div className="flex items-center gap-2 text-green-400 font-bold text-sm">
                <CheckCircle2 className="h-4 w-4" />
                Sent to hospital successfully!
                <button onClick={() => setState((s) => ({ ...s, done: false }))} className="ml-2 text-muted-foreground hover:text-foreground text-xs underline">Send another</button>
              </div>
            )}

            {state.file && state.preview && (
              <div className="space-y-3">
                <div className="relative inline-block">
                  {state.file.type.startsWith("video/") ? (
                    <video src={state.preview} controls className="max-h-40 max-w-full border border-border" />
                  ) : (
                    <img src={state.preview} alt="Preview" className="max-h-40 max-w-full object-cover border border-border" />
                  )}
                  <button
                    onClick={clearFile}
                    className="absolute top-1 right-1 bg-background border border-border p-0.5 hover:bg-destructive hover:border-destructive hover:text-white transition-colors"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
                <p className="text-xs text-muted-foreground font-mono">{state.file.name} ({(state.file.size / 1024).toFixed(0)} KB)</p>
                <input
                  type="text"
                  placeholder="Add a caption (optional)..."
                  value={state.caption}
                  onChange={(e) => setState((s) => ({ ...s, caption: e.target.value }))}
                  className="w-full bg-background border border-border px-3 py-2 text-sm font-mono outline-none focus:border-primary"
                />
                {state.error && <p className="text-xs text-destructive">{state.error}</p>}
                <Button
                  onClick={handleUpload}
                  disabled={state.uploading}
                  className="w-full rounded-none bg-primary hover:bg-primary/90 text-white font-bold uppercase tracking-wider h-10"
                >
                  <Upload className="h-4 w-4 mr-2" />
                  {state.uploading ? "Sending to Hospital..." : "Send to Hospital Now"}
                </Button>
              </div>
            )}
          </div>

          {media.length > 0 && (
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wider font-bold mb-2">Sent ({media.length})</p>
              <div className="grid grid-cols-3 gap-2">
                {media.map((m) => (
                  <div key={m.id} className="relative border border-border bg-secondary/10">
                    {m.fileType === "video" ? (
                      <video src={m.filePath} className="w-full h-20 object-cover" />
                    ) : (
                      <img src={m.filePath} alt={m.caption ?? m.fileName} className="w-full h-20 object-cover" />
                    )}
                    <div className="absolute bottom-0 left-0 right-0 bg-black/60 px-1 py-0.5">
                      <p className="text-[10px] text-white font-mono truncate">{m.caption ?? m.fileType}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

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

                <MediaUploader
                  emergencyId={emergency.id}
                  ambulanceId={ambulance.id}
                  ambulanceName={`${ambulance.driverName} (${ambulance.vehicleNumber})`}
                />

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
