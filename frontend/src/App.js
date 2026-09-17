import "@/App.css";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
import { AuthProvider } from "@/context/AuthContext";
import { ThemeProvider } from "@/context/ThemeContext";
import AuthCallback from "@/components/AuthCallback";
import DemoEntry from "@/components/DemoEntry";
import ProtectedRoute from "@/components/ProtectedRoute";
import Layout from "@/components/Layout";
import Landing from "@/pages/Landing";
import Onboarding from "@/pages/Onboarding";
import Dashboard from "@/pages/Dashboard";
import GoalPage from "@/pages/GoalPage";
import MissionsPage from "@/pages/MissionsPage";
import RoadmapPage from "@/pages/RoadmapPage";
import TasksPage from "@/pages/TasksPage";
import ResourcesPage from "@/pages/ResourcesPage";
import PracticePage from "@/pages/PracticePage";
import CoachPage from "@/pages/CoachPage";
import ProgressPage from "@/pages/ProgressPage";
import UpgradePage from "@/pages/UpgradePage";
import PaymentSuccess from "@/pages/PaymentSuccess";
import PaymentCancel from "@/pages/PaymentCancel";

function AppRouter() {
  const location = useLocation();
  // Process OAuth callback FIRST (synchronously) to avoid race conditions.
  if (location.hash?.includes("session_id=")) {
    return <AuthCallback />;
  }
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/demo" element={<DemoEntry />} />
      <Route element={<ProtectedRoute />}>
        <Route path="/onboarding" element={<Onboarding />} />
        <Route path="/upgrade" element={<UpgradePage />} />
        <Route path="/payment/success" element={<PaymentSuccess />} />
        <Route path="/payment/cancel" element={<PaymentCancel />} />
        <Route element={<Layout />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/missions" element={<MissionsPage />} />
          <Route path="/goal" element={<GoalPage />} />
          <Route path="/roadmap" element={<RoadmapPage />} />
          <Route path="/tasks" element={<TasksPage />} />
          <Route path="/resources" element={<ResourcesPage />} />
          <Route path="/practice" element={<PracticePage />} />
          <Route path="/coach" element={<CoachPage />} />
          <Route path="/progress" element={<ProgressPage />} />
        </Route>
      </Route>
    </Routes>
  );
}

function App() {
  return (
    <div className="App">
      <BrowserRouter>
        <ThemeProvider>
          <AuthProvider>
            <AppRouter />
            <Toaster position="top-center" richColors />
          </AuthProvider>
        </ThemeProvider>
      </BrowserRouter>
    </div>
  );
}

export default App;
