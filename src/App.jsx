import React from "react";
import { BrowserRouter, Routes, Route, Navigate, useLocation, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { Toaster } from "react-hot-toast";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AppProvider } from "./context/providers/AppProvider.jsx";
import { useAuth } from "./hooks/useAuth.jsx";
import Login from "./authPages/Login.jsx";
import Registration from "./authPages/Registartion.jsx";
import Contact from "./components/Contact.jsx";

import "./App.css";
import ProfileSuggestionsOverlay from "./components/ProfileSuggestionsOverlay.jsx";
import EmailVerificationOverlay from "./components/EmailVerificationOverlay.jsx";
import TermsOfService from "./pages/TermsOfService.jsx";
import PrivacyPolicy from "./pages/PrivacyPolicy.jsx";
import ForgotPassword from "./authPages/ForgotPassword.jsx";
import ResetPassword from "./authPages/ResetPassword.jsx";

const queryClient = new QueryClient();

const ProtectedRoute = ({ children }) => {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? children : <Navigate to="/login" />;
};

const EmailVerificationPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const {
    emailVerification,
    resendOTP,
    isEmailVerification,
    isResendingOTP,
  } = useAuth();

  const email = location.state?.email || "";
  const username = location.state?.username || email.split("@")[0] || "user";

  const handleVerify = (otp) => {
    emailVerification(
      { email, otp },
      {
        onSuccess: () => navigate("/contact"),
      },
    );
  };

  const handleResend = () => {
    resendOTP(
      { email, username },
      {
        onSuccess: () => toast.success("A fresh verification code has been sent."),
      },
    );
  };

  return (
    <EmailVerificationOverlay
      isOpen={true}
      onClose={() => navigate(-1)}
      email={email}
      onVerify={handleVerify}
      onResend={handleResend}
      isLoading={isEmailVerification}
      isResending={isResendingOTP}
    />
  );
};

const AppContent = () => {
  const { isAuthenticated } = useAuth();

  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Registration />} />
      <Route
        path="/contact"
        element={
          <ProtectedRoute>
            <Contact />
          </ProtectedRoute>
        }
      />
      <Route
        path="/suggestions"
        element={
          <ProtectedRoute>
            <ProfileSuggestionsOverlay />
          </ProtectedRoute>
        }
      />
      <Route path="/verify-email" element={<EmailVerificationPage />} />
      <Route path="/terms" element={<TermsOfService />} />
      <Route path="/privacy" element={<PrivacyPolicy />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password/:token" element={<ResetPassword />} />
      <Route path="/" element={<Navigate to={isAuthenticated ? "/contact" : "/login"} />} />
    </Routes>
  );
};

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AppProvider>
        <BrowserRouter basename={import.meta.env.BASE_URL}>
          <AppContent />
          <Toaster position="top-right" />
        </BrowserRouter>
      </AppProvider>
    </QueryClientProvider>
  );
}

export default App;