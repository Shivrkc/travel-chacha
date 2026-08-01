import React from "react";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { AuthProvider } from "./contexts/AuthContext";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import FloatingChacha from "./components/FloatingChacha";
import ProtectedRoute, { AdminRoute } from "./components/ProtectedRoute";
import ResetPasswordPage from "./pages/ResetPasswordPage";
import { usePresenceBeacon } from "./hooks/usePresenceBeacon";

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
import VerifyEmailPage from "./pages/VerifyEmailPage";
import BookingComparePage from "./pages/BookingComparePage";
import AdminPage from "./pages/AdminPage";
import PublicProfilePage from "./pages/PublicProfilePage";
import UserSearchPage from "./pages/UserSearchPage";

const AppLayout: React.FC = () => {
  const location = useLocation();

  // Silent background presence beacon — pings the backend with the logged-in
  // user's location every ~60s so the Community page can show "travelers
  // here right now". No-ops entirely when nobody is logged in.
  usePresenceBeacon();

  const hideNavAndFooter = ["/login", "/signup", "/forgot-password", "/verify-email"].includes(location.pathname) || location.pathname.startsWith("/reset-password");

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
          <Route path="/verify-email" element={<VerifyEmailPage />} />
          <Route path="/reset-password/:token" element={<ResetPasswordPage />} />
          <Route path="/book" element={<ProtectedRoute><BookingComparePage /></ProtectedRoute>} />
          <Route path="/admin" element={<AdminRoute><AdminPage /></AdminRoute>} />
          <Route path="/user/:username" element={<PublicProfilePage />} />
          <Route path="/search-users" element={<UserSearchPage />} />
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
