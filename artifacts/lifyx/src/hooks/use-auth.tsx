import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { UserProfile, Ambulance, Hospital } from "@workspace/api-client-react";

type Role = "public" | "ambulance" | "hospital" | null;

interface AuthContextType {
  role: Role;
  user: UserProfile | null;
  ambulance: Ambulance | null;
  hospital: Hospital | null;
  token: string | null;
  loginUser: (user: UserProfile, token: string) => void;
  loginAmbulance: (ambulance: Ambulance, token: string) => void;
  loginHospital: (hospital: Hospital, token: string) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [role, setRole] = useState<Role>(null);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [ambulance, setAmbulance] = useState<Ambulance | null>(null);
  const [hospital, setHospital] = useState<Hospital | null>(null);
  const [token, setToken] = useState<string | null>(null);

  useEffect(() => {
    const storedRole = localStorage.getItem("lifyx_role") as Role;
    const storedUser = localStorage.getItem("lifyx_user");
    const storedAmbulance = localStorage.getItem("lifyx_ambulance");
    const storedHospital = localStorage.getItem("lifyx_hospital");
    const storedToken = localStorage.getItem("lifyx_token");

    if (storedRole) {
      setRole(storedRole);
      setToken(storedToken);
      if (storedRole === "public" && storedUser) setUser(JSON.parse(storedUser));
      if (storedRole === "ambulance" && storedAmbulance) setAmbulance(JSON.parse(storedAmbulance));
      if (storedRole === "hospital" && storedHospital) setHospital(JSON.parse(storedHospital));
    }
  }, []);

  const loginUser = (newUser: UserProfile, newToken: string) => {
    setRole("public");
    setUser(newUser);
    setToken(newToken);
    localStorage.setItem("lifyx_role", "public");
    localStorage.setItem("lifyx_user", JSON.stringify(newUser));
    localStorage.setItem("lifyx_token", newToken);
  };

  const loginAmbulance = (newAmbulance: Ambulance, newToken: string) => {
    setRole("ambulance");
    setAmbulance(newAmbulance);
    setToken(newToken);
    localStorage.setItem("lifyx_role", "ambulance");
    localStorage.setItem("lifyx_ambulance", JSON.stringify(newAmbulance));
    localStorage.setItem("lifyx_token", newToken);
  };

  const loginHospital = (newHospital: Hospital, newToken: string) => {
    setRole("hospital");
    setHospital(newHospital);
    setToken(newToken);
    localStorage.setItem("lifyx_role", "hospital");
    localStorage.setItem("lifyx_hospital", JSON.stringify(newHospital));
    localStorage.setItem("lifyx_token", newToken);
  };

  const logout = () => {
    setRole(null);
    setUser(null);
    setAmbulance(null);
    setHospital(null);
    setToken(null);
    localStorage.removeItem("lifyx_role");
    localStorage.removeItem("lifyx_user");
    localStorage.removeItem("lifyx_ambulance");
    localStorage.removeItem("lifyx_hospital");
    localStorage.removeItem("lifyx_token");
  };

  return (
    <AuthContext.Provider
      value={{
        role,
        user,
        ambulance,
        hospital,
        token,
        loginUser,
        loginAmbulance,
        loginHospital,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
