import React, { useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { FaEnvelope, FaArrowLeft } from "react-icons/fa";
import { useAuth } from "../hooks/useAuth.jsx";
import "../css/password-reset.css";

const ForgotPassword = () => {
  const { forgotPassword, isRequestingPasswordReset } = useAuth();
  const [email, setEmail] = useState("");
  const handleSubmit = (event) => {
    event.preventDefault();
    forgotPassword(email, {
      onSuccess: (data) => toast.success(data.message),
      onError: (error) => toast.error(error.response?.data?.message || "Unable to send reset link"),
    });
  };
  return (
    <main className="password-page"><section className="password-card">
      <Link to="/login" className="password-back"><FaArrowLeft /> Back to login</Link>
      <div className="password-icon"><FaEnvelope /></div><h1>Forgot password?</h1>
      <p>Enter your email and we will send you a secure password reset link.</p>
      <form onSubmit={handleSubmit}><label htmlFor="reset-email">Email address</label><input id="reset-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} required placeholder="you@example.com" disabled={isRequestingPasswordReset} /><button type="submit" disabled={isRequestingPasswordReset}>{isRequestingPasswordReset ? "Sending..." : "Send reset link"}</button></form>
    </section></main>
  );
};
export default ForgotPassword;
