import { useState, useEffect, useRef } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useGetUserQrCode, useCreateEmergency, useUpdateEmergencyLocation, useUpdateHeartRate } from "@workspace/api-client-react";
import { QRCodeSVG } from "qrcode.react";
import { Button } from "@/components/ui/button";
import { Activity, Bluetooth, BluetoothConnected, LogOut, MapPin, AlertTriangle, CheckCircle2, Heart } from "lucide-react";

export default function PublicDashboard() {
  const { user, logout } = useAuth();
  const [emergencyId, setEmergencyId] = useState<string | null>(null);
  const [heartRate, setHeartRate] = useState<number | null>(null);
  const [btStatus, setBtStatus] = useState<"idle" | "connecting" | "connected" | "unsupported">("idle");
  const [sosStatus, setSosStatus] = useState<"idle" | "triggered" | "tracking">("idle");
  const [gpsError, setGpsError] = useState<string>("");
  const [showConfirm, setShowConfirm] = useState(false);
  const locationIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const { data: qrData } = useGetUserQrCode(user?.id ?? "", {
    query: { enabled: !!user?.id },
  });

  const createEmergencyMutation = useCreateEmergency({
    mutation: {
      onSuccess: (data) => {
        setEmergencyId(data.id);
        setSosStatus("tracking");
        startLocationTracking(data.id);
      },
    },
  });

  const updateLocationMutation = useUpdateEmergencyLocation();
  const updateHeartRateMutation = useUpdateHeartRate();

  const startLocationTracking = (eid: string) => {
    if (locationIntervalRef.current) clearInterval(locationIntervalRef.current);
    locationIntervalRef.current = setInterval(() => {
      navigator.geolocation.getCurrentPosition((pos) => {
        updateLocationMutation.mutate({
          emergencyId: eid,
          data: { latitude: pos.coords.latitude, longitude: pos.coords.longitude },
        });
      });
    }, 10000);
  };

  useEffect(() => {
    return () => {
      if (locationIntervalRef.current) clearInterval(locationIntervalRef.current);
    };
  }, []);

  const handleSOS = () => {
    if (!user) return;
    setShowConfirm(false);
    setGpsError("");
    setSosStatus("triggered");

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        createEmergencyMutation.mutate({
          data: {
            userId: user.id,
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
            heartRate: heartRate ?? undefined,
          },
        });
      },
      () => {
        setGpsError("GPS location unavailable. Using mock location.");
        createEmergencyMutation.mutate({
          data: {
            userId: user.id,
            latitude: 28.6139 + Math.random() * 0.01,
            longitude: 77.2090 + Math.random() * 0.01,
            heartRate: heartRate ?? undefined,
          },
        });
      },
      { timeout: 5000 }
    );
  };

  const handleBluetooth = async () => {
    if (!navigator.bluetooth) {
      setBtStatus("unsupported");
      return;
    }
    setBtStatus("connecting");
    try {
      const device = await navigator.bluetooth.requestDevice({
        filters: [{ services: ["heart_rate"] }],
      });
      const server = await device.gatt?.connect();
      const service = await server?.getPrimaryService("heart_rate");
      const characteristic = await service?.getCharacteristic("heart_rate_measurement");
      await characteristic?.startNotifications();
      characteristic?.addEventListener("characteristicvaluechanged", (event: Event) => {
        const value = (event.target as BluetoothRemoteGATTCharacteristic).value;
        if (value) {
          const flags = value.getUint8(0);
          const rate = flags & 0x1 ? value.getUint16(1, true) : value.getUint8(1);
          setHeartRate(rate);
          if (emergencyId) {
            updateHeartRateMutation.mutate({ emergencyId, data: { heartRate: rate } });
          }
        }
      });
      setBtStatus("connected");
    } catch {
      setBtStatus("idle");
    }
  };

  if (!user) return null;

  return (
    <div className="min-h-[100dvh] bg-background text-foreground flex flex-col">
      <div className="p-4 border-b border-border flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Activity className="h-5 w-5 text-primary" />
          <span className="font-black uppercase tracking-widest text-sm">LIFYX</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-muted-foreground uppercase font-mono">{user.name}</span>
          <button onClick={logout} className="text-muted-foreground hover:text-foreground transition-colors">
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="flex-1 p-4 md:p-6 max-w-2xl mx-auto w-full space-y-6">
        <div className="bg-secondary border border-border p-4">
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1">
              <p className="text-xs text-muted-foreground uppercase tracking-widest font-bold mb-1">Medical ID</p>
              <p className="font-mono text-primary font-bold text-lg">{user.medicalId}</p>
              <p className="text-sm text-muted-foreground mt-1">{user.name}</p>
              {user.bloodType && <span className="inline-block mt-2 text-xs font-mono bg-destructive/20 text-destructive px-2 py-1 font-bold">Blood: {user.bloodType}</span>}
              {user.allergies && <p className="text-xs text-muted-foreground mt-1">Allergies: {user.allergies}</p>}
              {user.medicalConditions && <p className="text-xs text-muted-foreground">Conditions: {user.medicalConditions}</p>}
            </div>
            {qrData && (
              <div className="bg-white p-2">
                <QRCodeSVG value={qrData.qrData} size={100} />
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleBluetooth}
            disabled={btStatus === "connecting"}
            className={`flex items-center gap-2 px-4 py-2 border text-sm font-bold uppercase tracking-wide transition-colors ${
              btStatus === "connected"
                ? "border-green-500 text-green-400 bg-green-950/30"
                : btStatus === "connecting"
                ? "border-border text-muted-foreground"
                : "border-border hover:border-primary text-muted-foreground hover:text-foreground"
            }`}
          >
            {btStatus === "connected" ? <BluetoothConnected className="h-4 w-4" /> : <Bluetooth className="h-4 w-4" />}
            {btStatus === "idle" && "Scan Bluetooth"}
            {btStatus === "connecting" && "Connecting..."}
            {btStatus === "connected" && "Connected"}
            {btStatus === "unsupported" && "Not Supported"}
          </button>

          {heartRate !== null && (
            <div className="flex items-center gap-2 px-4 py-2 bg-destructive/20 border border-destructive">
              <Heart className="h-4 w-4 text-destructive animate-pulse" />
              <span className="font-mono font-bold text-destructive">{heartRate} BPM</span>
            </div>
          )}
        </div>

        {btStatus === "unsupported" && (
          <p className="text-xs text-muted-foreground">Web Bluetooth is not supported in this browser. Use Chrome on desktop/Android.</p>
        )}

        {gpsError && <p className="text-xs text-yellow-500">{gpsError}</p>}

        {sosStatus === "idle" && (
          <button
            onClick={() => setShowConfirm(true)}
            className="w-full h-40 bg-primary hover:bg-primary/90 active:bg-primary/80 text-white font-black text-5xl uppercase tracking-widest border-b-8 border-r-8 border-red-950 active:border-0 active:translate-y-2 active:translate-x-2 transition-all relative overflow-hidden"
          >
            <span className="relative z-10">SOS</span>
            <div className="absolute inset-0 bg-gradient-to-b from-white/10 to-transparent pointer-events-none" />
          </button>
        )}

        {showConfirm && (
          <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-6 z-50">
            <div className="bg-background border-2 border-primary p-8 max-w-sm w-full text-center">
              <AlertTriangle className="h-12 w-12 text-primary mx-auto mb-4" />
              <h2 className="text-2xl font-black uppercase mb-2">Confirm SOS</h2>
              <p className="text-muted-foreground text-sm mb-6 uppercase tracking-wide">
                This will alert all nearby ambulances and hospitals with your live location.
              </p>
              <div className="flex gap-3">
                <Button
                  onClick={() => setShowConfirm(false)}
                  variant="outline"
                  className="flex-1 rounded-none uppercase font-bold"
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleSOS}
                  className="flex-1 rounded-none uppercase font-bold bg-primary hover:bg-primary/90 text-white"
                >
                  Send SOS
                </Button>
              </div>
            </div>
          </div>
        )}

        {sosStatus === "triggered" && (
          <div className="w-full h-40 bg-primary/20 border-2 border-primary flex items-center justify-center">
            <div className="text-center">
              <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-3" />
              <p className="text-primary font-bold uppercase tracking-wider">Getting Location...</p>
            </div>
          </div>
        )}

        {sosStatus === "tracking" && (
          <div className="bg-destructive/10 border-2 border-destructive p-6 text-center">
            <CheckCircle2 className="h-12 w-12 text-destructive mx-auto mb-3" />
            <p className="text-destructive font-black text-xl uppercase tracking-wider mb-1">SOS Active</p>
            <p className="text-muted-foreground text-sm uppercase tracking-wide">Ambulances & hospital notified</p>
            <div className="flex items-center justify-center gap-2 mt-3">
              <MapPin className="h-4 w-4 text-muted-foreground" />
              <span className="text-xs text-muted-foreground font-mono">Live location tracking: ON</span>
            </div>
            <p className="text-xs text-muted-foreground mt-1 font-mono">Case ID: {emergencyId?.slice(0, 8)}</p>
          </div>
        )}

        <div className="bg-secondary border border-border p-4">
          <p className="text-xs text-muted-foreground uppercase tracking-widest font-bold mb-2">Emergency Contact</p>
          {user.emergencyContact ? (
            <div>
              <p className="font-medium">{user.emergencyContact}</p>
              <p className="text-sm text-muted-foreground font-mono">{user.emergencyContactPhone}</p>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">No emergency contact set</p>
          )}
        </div>
      </div>
    </div>
  );
}
