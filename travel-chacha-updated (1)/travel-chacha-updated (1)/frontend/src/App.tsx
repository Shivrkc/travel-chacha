import React from "react";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { AuthProvider } from "./contexts/AuthContext";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import FloatingChacha from "./components/FloatingChacha";
import ProtectedRoute from "./components/ProtectedRoute";

// Pages
import LandingPage from "./pages/LandingPage";
import LoginPage from "./pages/LoginPage";
import SignupPage from "./pages/SignupPage";
import DashboardPage from "./pages/DashboardPage";
import DestinationExplorerPage from "./pages/DestinationExplorerPage";
import TripPlannerPage from "./pages/TripPlannerPage";
import BudgetPlannerPage from "./pages/BudgetPlannerPage";
import CommunityPage from "./pages/CommunityPage";
import LocalConnectPage from "./pages/LocalConnectPage";
import ProfilePage from "./pages/ProfilePage";
import PrivacyPolicyPage from "./pages/PrivacyPolicyPage";
import TermsOfServicePage from "./pages/TermsOfServicePage";
import ForgotPasswordPage from "./pages/ForgotPasswordPage";

const AppLayout: React.FC = () => {
  const location = useLocation();
  const hideNavAndFooter = ["/login", "/signup", "/forgot-password"].includes(location.pathname);

  return (
    <div className="flex flex-col min-h-screen bg-gray-50/50">
      {!hideNavAndFooter && <Navbar />}
      
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignupPage />} />
          <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
          <Route path="/explore" element={<DestinationExplorerPage />} />
          <Route path="/planner" element={<ProtectedRoute><TripPlannerPage /></ProtectedRoute>} />
          <Route path="/budget" element={<ProtectedRoute><BudgetPlannerPage /></ProtectedRoute>} />
          <Route path="/community" element={<CommunityPage />} />
          <Route path="/local-connect" element={<LocalConnectPage />} />
          <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
          <Route path="/privacy" element={<PrivacyPolicyPage />} />
          <Route path="/terms" element={<TermsOfServicePage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        </Routes>
      </main>

      {!hideNavAndFooter && <Footer />}
      <FloatingChacha />
    </div>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppLayout />
      </BrowserRouter>
    </AuthProvider>
  );
}