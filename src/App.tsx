import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { AppSettingsProvider } from "@/contexts/AppSettingsContext";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";

import Index from "./pages/Index";
import Login from "./pages/Login";
import Tracking from "./pages/Tracking";
import Dashboard from "./pages/dashboard/Dashboard";
import Shipments from "./pages/dashboard/Shipments";
import MyTasks from "./pages/dashboard/MyTasks";
import Users from "./pages/dashboard/Users";
import Couriers from "./pages/dashboard/Couriers";
import Statistics from "./pages/dashboard/Statistics";
import Settings from "./pages/dashboard/Settings";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <AppSettingsProvider>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<Index />} />
              <Route path="/login" element={<Login />} />
              <Route path="/tracking" element={<Tracking />} />
              
              <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
              <Route path="/dashboard/shipments" element={<ProtectedRoute allowedRoles={['admin', 'staff']}><Shipments /></ProtectedRoute>} />
              <Route path="/dashboard/my-tasks" element={<ProtectedRoute allowedRoles={['courier']}><MyTasks /></ProtectedRoute>} />
              <Route path="/dashboard/users" element={<ProtectedRoute allowedRoles={['admin']}><Users /></ProtectedRoute>} />
              <Route path="/dashboard/couriers" element={<ProtectedRoute allowedRoles={['admin', 'staff']}><Couriers /></ProtectedRoute>} />
              <Route path="/dashboard/statistics" element={<ProtectedRoute allowedRoles={['admin']}><Statistics /></ProtectedRoute>} />
              <Route path="/dashboard/settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />
              
              <Route path="*" element={<NotFound />} />
            </Routes>
          </BrowserRouter>
        </TooltipProvider>
      </AppSettingsProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
