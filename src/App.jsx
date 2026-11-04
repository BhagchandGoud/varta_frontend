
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
import PrivacyPolicy from "./pages/DataPolicy.jsx";
import ForgotPassword from "./authPages/ForgotPassword.jsx";
import ResetPassword from "./authPages/ResetPassword.jsx";
import LandingPage from "./components/LandingPage.jsx";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: (failureCount, error) => {
        if (error?.response?.status === 429) return false;
        return failureCount < 2;
      },
    },
  },
});
const OTP_LIFETIME_MS = 10 * 60 * 1000;

const clearPendingEmail = () => {
  try {
    localStorage.removeItem("pendingEmail");
    localStorage.removeItem("pendingEmailTimestamp");
  } catch {}
};

const getStoredPendingEmail = () => {
  try {
    const pendingEmail = localStorage.getItem("pendingEmail") || "";
    const rawTimestamp = localStorage.getItem("pendingEmailTimestamp");
    const pendingEmailTimestamp = rawTimestamp === null || rawTimestamp === "" ? NaN : Number(rawTimestamp);

    if (!pendingEmail) return "";

    if (!Number.isFinite(pendingEmailTimestamp)) {
      clearPendingEmail();
      return "";
    }

    if (Date.now() - pendingEmailTimestamp > OTP_LIFETIME_MS) {
      clearPendingEmail();
      return "";
    }

    return pendingEmail;
  } catch {
    return "";
  }
};

const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, isStorageReady } = useAuth();

  if (!isStorageReady) {
    return null;
  }

  return isAuthenticated ? children : <Navigate to="/login" replace />;
};

const PublicRoute = ({ children, redirectTo = "/contact" }) => {
  const { isAuthenticated, isStorageReady } = useAuth();

  if (!isStorageReady) {
    return null;
  }

  return isAuthenticated ? <Navigate to={redirectTo} replace /> : children;
};

const LandingRoute = () => {
  const { isAuthenticated, isStorageReady } = useAuth();

  if (!isStorageReady) {
    return null;
  }

  return isAuthenticated ? <Navigate to="/contact" replace /> : <LandingPage />;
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

  const email = location.state?.email || getStoredPendingEmail();
  const username = location.state?.username || (email ? email.split("@")[0] : "user");

  const handleVerify = (otp) => {
    emailVerification(
      { email, otp },
      {
        onSuccess: () => {
          clearPendingEmail();
          navigate("/contact");
        },
      },
    );
  };

  const handleClose = () => {
    clearPendingEmail();
    navigate(-1);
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
      onClose={handleClose}
      email={email}
      onVerify={handleVerify}
      onResend={handleResend}
      isLoading={isEmailVerification}
      isResending={isResendingOTP}
    />
  );
};

const AppContent = () => {
  return (
    <Routes>
      <Route
        path="/login"
        element={
          <PublicRoute>
            <Login />
          </PublicRoute>
        }
      />
      <Route
        path="/register"
        element={
          <PublicRoute>
            <Registration />
          </PublicRoute>
        }
      />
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
      <Route path="/" element={<LandingRoute />} />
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