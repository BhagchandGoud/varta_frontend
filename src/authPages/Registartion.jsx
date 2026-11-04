import React, { useState  , useEffect} from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { useAuth } from "../hooks/useAuth.jsx";
import {
  FaUser,
  FaEnvelope,
  FaLock,
  FaUserPlus,
  FaCheckCircle,
  FaTimesCircle,
  FaArrowLeft,
} from "react-icons/fa";
import EmailVerificationOverlay from "../components/EmailVerificationOverlay.jsx";
import logo from '../assets/varta.logo.svg';
import "../css/register.css";

const Registration = () => {
  const navigate = useNavigate();
  const {
    register,
    isRegistering,
    emailVerification,
    resendOTP,
    isEmailVerification,
    isResendingOTP,
  } = useAuth();
  const [formData, setFormData] = useState({
    username: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [errors, setErrors] = useState({});
  const [showPasswordRequirements, setShowPasswordRequirements] =
    useState(false);

  const [showVerification, setShowVerification] = useState(false);
  const [pendingEmail, setPendingEmail] = useState("");

  useEffect(() => {
    try {
      const storedPending = localStorage.getItem("pendingEmail") || "";
      const rawTimestamp = localStorage.getItem("pendingEmailTimestamp");
      const storedTimestamp = rawTimestamp === null || rawTimestamp === "" ? NaN : Number(rawTimestamp);

      if (!storedPending || !storedPending.includes("@")) {
        localStorage.removeItem("pendingEmail");
        localStorage.removeItem("pendingEmailTimestamp");
        return;
      }

      if (!Number.isFinite(storedTimestamp)) {
        localStorage.removeItem("pendingEmail");
        localStorage.removeItem("pendingEmailTimestamp");
        return;
      }

      if (Date.now() - storedTimestamp > 10 * 60 * 1000) {
        localStorage.removeItem("pendingEmail");
        localStorage.removeItem("pendingEmailTimestamp");
        return;
      }

      if (storedPending && storedPending.includes("@")) {
        setPendingEmail(storedPending);
        setShowVerification(true);
      }
    } catch {}
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));

    // Clear error for this field
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.username.trim()) {
      newErrors.username = "Username is required";
    } else if (formData.username.length < 3) {
      newErrors.username = "Username must be at least 3 characters";
    }

    if (!formData.email.trim()) {
      newErrors.email = "Email is required";
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = "Please enter a valid email address";
    }

    if (!formData.password) {
      newErrors.password = "Password is required";
    } else if (formData.password.length < 6) {
      newErrors.password = "Password must be at least 6 characters";
    }

    if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = "Passwords do not match";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      toast.error("Please fix the errors before submitting");
      return;
    }

    const { confirmPassword, ...registrationData } = formData;

    register(registrationData, {
      onSuccess: (data) => {
        if (data.success) {
          setPendingEmail(formData.email);
          try {
            localStorage.setItem("pendingEmail", formData.email);
            localStorage.setItem("pendingEmailTimestamp", Date.now().toString());
          } catch {}
          setShowVerification(true);
          toast.success("Verification code sent to your email!");
        }
      },
    });
  };

  const handleVerifyOTP = (otp) => {
    emailVerification(
      {
        email: pendingEmail,
        otp: otp,
      },
      {
        onSuccess: (data) => {
          try {
            localStorage.removeItem("pendingEmail");
            localStorage.removeItem("pendingEmailTimestamp");
          } catch {}
          setShowVerification(false);
          navigate("/contact");
        },
        onError: (error) => {
        },
      },
    );
  };

  const handleResendOTP = () => {
    resendOTP(
      {
        email: pendingEmail,
        username: formData.username,
      },
      {
        onSuccess: () => {
          toast.success("A fresh verification code has been sent.");
        },
      },
    );
  };

  const handleCloseVerification = () => {
    try {
      localStorage.removeItem("pendingEmail");
      localStorage.removeItem("pendingEmailTimestamp");
    } catch {}
    setShowVerification(false);
  };

  // Password strength checker
  const getPasswordStrength = (password) => {
    let strength = 0;
    if (password.length >= 6) strength++;
    if (password.match(/[a-z]/) && password.match(/[A-Z]/)) strength++;
    if (password.match(/\d/)) strength++;
    if (password.match(/[^a-zA-Z\d]/)) strength++;
    return strength;
  };

  const getStrengthLabel = (strength) => {
    if (strength === 0) return "";
    if (strength <= 1) return "Weak";
    if (strength === 2) return "Fair";
    if (strength === 3) return "Good";
    return "Strong";
  };

  const getStrengthColor = (strength) => {
    if (strength === 0) return "";
    if (strength <= 1) return "weak";
    if (strength === 2) return "medium";
    if (strength === 3) return "strong";
    return "strong";
  };

  const passwordStrength = getPasswordStrength(formData.password);
  const strengthLabel = getStrengthLabel(passwordStrength);
  const strengthColor = getStrengthColor(passwordStrength);

  return (
    <div className="register-page">
      <div className="register-container">
        {/* Left Side - Logo */}
        <div className="register-brand">
          <div className="logo-container">
            <img src={logo} alt="Varta Logo" className="logo-image" />
            <div className="brand-subtitle">
              
              <h2>Start Your Journey</h2>
              <p>Join our community and start connecting</p>
            </div>
          </div>
        </div>

        {/* Right Side - Registration Form */}
        <div className="register-form-container">
          <div className="register-header">
            <h1>Welcome , Create Account</h1>
            
            <p>Join our community and start connecting</p>
          </div>

          <div className="register-card">
            <form className="register-form" onSubmit={handleSubmit}>
              {/* Username Field */}
              <div className="form-group">
                <label htmlFor="username">
                  <span className="label-icon">
                    <FaUser />
                  </span>
                  Username
                </label>
                <div className="input-wrapper">
                  <span className="input-icon">
                    <FaUser />
                  </span>
                  <input
                    id="username"
                    name="username"
                    type="text"
                    required
                    value={formData.username}
                    onChange={handleChange}
                    className={`input-field ${errors.username ? "error" : ""}`}
                    placeholder="Enter your username"
                    disabled={isRegistering || isEmailVerification}
                    maxLength={20}
                  />
                </div>
                {errors.username && (
                  <div className="error-message" style={{ marginTop: "4px" }}>
                    <span className="error-icon">⚠️</span>
                    <span className="error-text">{errors.username}</span>
                  </div>
                )}
              </div>

              {/* Email Field */}
              <div className="form-group">
                <label htmlFor="email">
                  <span className="label-icon">
                    <FaEnvelope />
                  </span>
                  Email Address
                </label>
                <div className="input-wrapper">
                  <span className="input-icon">
                    <FaEnvelope />
                  </span>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    required
                    value={formData.email}
                    onChange={handleChange}
                    className={`input-field ${errors.email ? "error" : ""}`}
                    placeholder="you@example.com"
                    disabled={isRegistering || isEmailVerification}
                  />
                </div>
                {errors.email && (
                  <div className="error-message" style={{ marginTop: "4px" }}>
                    <span className="error-icon">⚠️</span>
                    <span className="error-text">{errors.email}</span>
                  </div>
                )}
              </div>

              {/* Password Field */}
              <div className="form-group">
                <label htmlFor="password">
                  <span className="label-icon">
                    <FaLock />
                  </span>
                  Password
                </label>
                <div className="input-wrapper">
                  <span className="input-icon">
                    <FaLock />
                  </span>
                  <input
                    id="password"
                    name="password"
                    type="password"
                    required
                    value={formData.password}
                    onChange={handleChange}
                    onFocus={() => setShowPasswordRequirements(true)}
                    onBlur={() => setShowPasswordRequirements(false)}
                    className={`input-field ${errors.password ? "error" : ""} ${formData.password && !errors.password ? "success" : ""}`}
                    placeholder="Minimum 6 characters"
                    disabled={isRegistering}
                  />
                </div>

                {/* Password Strength */}
                {formData.password && (
                  <>
                    <div className="password-strength">
                      {[...Array(4)].map((_, i) => (
                        <div
                          key={i}
                          className={`strength-bar ${i < passwordStrength ? strengthColor : ""}`}
                        />
                      ))}
                    </div>
                    <div className="strength-text">
                      {strengthLabel && `Strength: ${strengthLabel}`}
                    </div>
                  </>
                )}

                {/* Password Requirements */}
                {showPasswordRequirements && (
                  <div className="password-requirements">
                    <div
                      className={`req-item ${formData.password.length >= 6 ? "valid" : "invalid"}`}
                    >
                      <span className="req-icon">
                        {formData.password.length >= 6 ? (
                          <FaCheckCircle />
                        ) : (
                          <FaTimesCircle />
                        )}
                      </span>
                      At least 6 characters
                    </div>
                    <div
                      className={`req-item ${/[a-z]/.test(formData.password) && /[A-Z]/.test(formData.password) ? "valid" : "invalid"}`}
                    >
                      <span className="req-icon">
                        {/[a-z]/.test(formData.password) &&
                        /[A-Z]/.test(formData.password) ? (
                          <FaCheckCircle />
                        ) : (
                          <FaTimesCircle />
                        )}
                      </span>
                      Contains uppercase and lowercase letters
                    </div>
                    <div
                      className={`req-item ${/\d/.test(formData.password) ? "valid" : "invalid"}`}
                    >
                      <span className="req-icon">
                        {/\d/.test(formData.password) ? (
                          <FaCheckCircle />
                        ) : (
                          <FaTimesCircle />
                        )}
                      </span>
                      Contains a number
                    </div>
                    <div
                      className={`req-item ${/[^a-zA-Z\d]/.test(formData.password) ? "valid" : "invalid"}`}
                    >
                      <span className="req-icon">
                        {/[^a-zA-Z\d]/.test(formData.password) ? (
                          <FaCheckCircle />
                        ) : (
                          <FaTimesCircle />
                        )}
                      </span>
                      Contains a special character
                    </div>
                  </div>
                )}

                {errors.password && (
                  <div className="error-message" style={{ marginTop: "4px" }}>
                    <span className="error-icon">⚠️</span>
                    <span className="error-text">{errors.password}</span>
                  </div>
                )}
              </div>

              {/* Confirm Password Field */}
              <div className="form-group">
                <label htmlFor="confirmPassword">
                  <span className="label-icon">
                    <FaLock />
                  </span>
                  Confirm Password
                </label>
                <div className="input-wrapper">
                  <span className="input-icon">
                    <FaLock />
                  </span>
                  <input
                    id="confirmPassword"
                    name="confirmPassword"
                    type="password"
                    required
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    className={`input-field ${errors.confirmPassword ? "error" : ""} ${formData.confirmPassword && !errors.confirmPassword && formData.password === formData.confirmPassword ? "success" : ""}`}
                    placeholder="Confirm your password"
                    disabled={isRegistering}
                  />
                </div>
                {errors.confirmPassword && (
                  <div className="error-message" style={{ marginTop: "4px" }}>
                    <span className="error-icon">⚠️</span>
                    <span className="error-text">{errors.confirmPassword}</span>
                  </div>
                )}
                {formData.confirmPassword &&
                  formData.password === formData.confirmPassword &&
                  !errors.confirmPassword && (
                    <div className="success-message" style={{ marginTop: "4px" }}>
                      <span className="error-icon">✓</span>
                      <span className="error-text">Passwords match</span>
                    </div>
                  )}
              </div>

              {/* Terms Checkbox */}
              <label className="terms-checkbox">
                <input
                  id="terms"
                  name="terms"
                  type="checkbox"
                  required
                  disabled={isRegistering || isEmailVerification}
                />
                <span className="terms-label">
                  I agree to the{" "}
                  <Link to="/terms" className="terms-link">
                    Terms of Service
                  </Link>{" "}
                  and{" "}
                  <Link to="/privacy" className="terms-link">
                    Privacy Policy
                  </Link>
                </span>
              </label>

              {/* Submit Button */}
              <button
                type="submit"
                className="btn-primary"
                disabled={isRegistering}
              >
                {isRegistering ? (
                  <>
                    <span className="btn-spinner"></span>
                    Creating account...
                  </>
                ) : (
                  <>
                    <FaUserPlus />
                    Create Account
                  </>
                )}
              </button>
            </form>

            {/* Divider */}
            <div className="divider">
              <span>or sign up with</span>
            </div>

            {/* Footer */}
            <div className="register-footer">
              <p>
                Already have an account?{" "}
                <Link to="/login" className="login-link">
                  Sign in
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Email Verification Overlay */}
      <EmailVerificationOverlay
        isOpen={showVerification}
        onClose={handleCloseVerification}
        email={pendingEmail}
        onVerify={handleVerifyOTP}
        onResend={handleResendOTP}
        isLoading={isEmailVerification}
        isResending={isResendingOTP}
      />
    </div>
  );
};

export default Registration;