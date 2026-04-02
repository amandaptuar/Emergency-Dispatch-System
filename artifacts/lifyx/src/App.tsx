import { Switch, Route, Router as WouterRouter, useLocation } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/hooks/use-auth";
import { useEffect } from "react";
import NotFound from "@/pages/not-found";

import Home from "@/pages/home";
import RoleSelect from "@/pages/role";
import PublicLogin from "@/pages/login";
import AmbulanceLogin from "@/pages/ambulance-login";
import HospitalLogin from "@/pages/hospital-login";
import PublicDashboard from "@/pages/dashboard";
import AmbulanceDashboard from "@/pages/ambulance-dashboard";
import HospitalDashboard from "@/pages/hospital-dashboard";

const queryClient = new QueryClient();

function ProtectedRoute({ component: Component, allowedRole }: { component: any, allowedRole: string }) {
  const { role } = useAuth();
  const [, setLocation] = useLocation();

  useEffect(() => {
    if (!role) {
      setLocation("/role");
    } else if (role !== allowedRole) {
      if (role === "public") setLocation("/dashboard");
      if (role === "ambulance") setLocation("/ambulance/dashboard");
      if (role === "hospital") setLocation("/hospital/dashboard");
    }
  }, [role, allowedRole, setLocation]);

  if (role === allowedRole) {
    return <Component />;
  }

  return null;
}

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/role" component={RoleSelect} />
      <Route path="/login" component={PublicLogin} />
      <Route path="/ambulance/login" component={AmbulanceLogin} />
      <Route path="/hospital/login" component={HospitalLogin} />
      
      <Route path="/dashboard">
        {() => <ProtectedRoute component={PublicDashboard} allowedRole="public" />}
      </Route>
      <Route path="/ambulance/dashboard">
        {() => <ProtectedRoute component={AmbulanceDashboard} allowedRole="ambulance" />}
      </Route>
      <Route path="/hospital/dashboard">
        {() => <ProtectedRoute component={HospitalDashboard} allowedRole="hospital" />}
      </Route>

      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <AuthProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <Router />
          </WouterRouter>
          <Toaster />
        </AuthProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
