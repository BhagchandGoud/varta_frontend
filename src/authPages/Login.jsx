import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { useAuth } from "../hooks/useAuth.jsx";
import { FaEnvelope, FaLock, FaUserPlus } from "react-icons/fa";
import logo from '../assets/varta.logo.svg';
import '../css/login.css';

const Login = () => {
  const navigate = useNavigate();
  const { login, isLoggingIn } = useAuth();
  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });
  const [rememberMe, setRememberMe] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.email || !formData.password) {
      toast.error("Please fill in all fields");
      return;
    }

    login(formData, {
      onSuccess: (data) => {
        if (data.success) {
          if(data.user?.isEmailVerified){
             navigate("/contact");
          }else{
            toast.error("Please verify your email first!");
            navigate("/verify-email", { 
              state: { 
                email: formData.email,
                isNewRegistration: false
              }
            });
          }
        }
      }
    });
  };

  return (
    <div className="login-page">
      <div className="login-container">
        {/* Left Side - Logo */}
        <div className="login-brand">
          <div className="logo-container">
            <img src={logo} alt="Varta Logo" className="logo-image" />
           <div className="brand-subtitle">
              <h2>Connect. Collaborate. Conquer.</h2>
              <p>Your all-in-one communication platform</p>
            </div>
          </div>
        </div>

        {/* Right Side - Login Form */}
        <div className="login-form-container">
          <div className="login-header">
            <h1>Welcome Back</h1>
            <p>Sign in to continue to your account</p>
          </div>

          <div className="login-card">
            <form className="login-form" onSubmit={handleSubmit}>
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
                    className="input-field"
                    placeholder="you@example.com"
                    disabled={isLoggingIn}
                  />
                </div>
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
                    className="input-field"
                    placeholder="Enter your password"
                    disabled={isLoggingIn}
                  />
                </div>
              </div>

              {/* Options */}
              <div className="form-options">
                <label className="remember-me">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    disabled={isLoggingIn}
                  />
                  <span>Remember me</span>
                </label>
                <Link to="/forgot-password" className="forgot-link">
                  Forgot password?
                </Link>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                className="btn-primary"
                disabled={isLoggingIn}
              >
                {isLoggingIn ? (
                  <>
                    <span className="btn-spinner"></span>
                    Signing in...
                  </>
                ) : (
                  'Sign in'
                )}
              </button>
            </form>

            {/* Divider */}
            {/* <div className="divider">
              <span>or continue with</span>
            </div> */}

            {/* Footer */}
            <div className="login-footer">
              <p>
                Don't have an account?{' '}
                <Link to="/register" className="register-link">
                  <FaUserPlus style={{ marginRight: '4px', fontSize: '14px' }} />
                  Create one now
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;