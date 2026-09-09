import React, { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { FaLock, FaArrowLeft } from "react-icons/fa";
import { useAuth } from "../hooks/useAuth.jsx";
import "../css/password-reset.css";

const ResetPassword = () => {
  const { token } = useParams();
  const navigate = useNavigate();
  const { resetPassword, isResettingPassword } = useAuth();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const handleSubmit = (event) => {
    event.preventDefault();
    if (password.length < 6) return toast.error("Password must be at least 6 characters");
    if (password !== confirmPassword) return toast.error("Passwords do not match");
    resetPassword({ token, password }, { onSuccess: (data) => { toast.success(data.message); navigate("/login"); }, onError: (error) => toast.error(error.response?.data?.message || "Unable to reset password") });
  };
  return (
    <main className="password-page"><section className="password-card">
      <Link to="/login" className="password-back"><FaArrowLeft /> Back to login</Link>
      <div className="password-icon"><FaLock /></div><h1>Create new password</h1>
      <p>Choose a strong password for your Varta account.</p>
      <form onSubmit={handleSubmit}><label htmlFor="new-password">New password</label><input id="new-password" type="password" minLength="6" value={password} onChange={(event) => setPassword(event.target.value)} required disabled={isResettingPassword} /><label htmlFor="confirm-password">Confirm password</label><input id="confirm-password" type="password" minLength="6" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} required disabled={isResettingPassword} /><button type="submit" disabled={isResettingPassword}>{isResettingPassword ? "Updating..." : "Update password"}</button></form>
    </section></main>
  );
};
export default ResetPassword;
