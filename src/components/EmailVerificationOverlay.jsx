import React, { useState, useRef, useEffect } from 'react';
import { FaEnvelope, FaCheck, FaTimes, FaSpinner } from 'react-icons/fa';
import { MdVerified } from 'react-icons/md';
import logo from '../assets/varta.logo.svg';
import '../css/EmailVerificationOverlay.css';

const EmailVerificationOverlay = ({ 
  isOpen, 
  onClose, 
  email = "user@example.com",
  onVerify,
  onResend,
  isLoading = false,
  isResending = false,
}) => {
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const inputRefs = useRef([]);

  useEffect(() => {
    if (isOpen) {
      // Reset OTP when overlay opens
      setOtp(['', '', '', '', '', '']);
      setError('');
      setSuccess(false);
      // Focus first input
      setTimeout(() => {
        if (inputRefs.current[0]) {
          inputRefs.current[0].focus();
        }
      }, 100);
    }
  }, [isOpen]);

  const handleOtpChange = (index, value) => {
    // Only allow numbers
    if (!/^\d*$/.test(value)) return;

    const newOtp = [...otp];
    newOtp[index] = value.slice(0, 1);
    setOtp(newOtp);

    // Clear error when user types
    if (error) setError('');

    // Auto-advance to next input
    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index, e) => {
    // Handle backspace
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }

    // Handle left arrow
    if (e.key === 'ArrowLeft' && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }

    // Handle right arrow
    if (e.key === 'ArrowRight' && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }

    // Handle paste
    if (e.key === 'v' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      navigator.clipboard.readText().then(text => {
        const digits = text.replace(/\D/g, '').slice(0, 6);
        const newOtp = [...otp];
        digits.split('').forEach((digit, i) => {
          if (i < 6) newOtp[i] = digit;
        });
        setOtp(newOtp);
        if (digits.length < 6) {
          inputRefs.current[digits.length]?.focus();
        } else {
          inputRefs.current[5]?.focus();
        }
      });
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const text = e.clipboardData.getData('text');
    const digits = text.replace(/\D/g, '').slice(0, 6);
    const newOtp = [...otp];
    digits.split('').forEach((digit, i) => {
      if (i < 6) newOtp[i] = digit;
    });
    setOtp(newOtp);
    if (digits.length < 6) {
      inputRefs.current[digits.length]?.focus();
    } else {
      inputRefs.current[5]?.focus();
    }
  };

  const handleVerify = () => {
    const otpValue = otp.join('');
    if (otpValue.length < 6) {
      setError('Please enter the complete 6-digit OTP');
      return;
    }

    setSuccess(true);
    setTimeout(() => {
      if (onVerify) {
        onVerify(otpValue);
      }
    }, 1500);
  };

  const handleClose = () => {
    if (!isLoading && !success && onClose) {
      onClose();
    }
  };

  const handleResendCode = () => {
    if (isLoading || isResending || success) return;

    setError('');
    setSuccess(false);
    setOtp(['', '', '', '', '', '']);
    if (onResend) {
      onResend();
    }
    setTimeout(() => inputRefs.current[0]?.focus(), 50);
  };

  if (!isOpen) return null;

  return (
    <div className="verification-overlay" onClick={handleClose}>
      <div className="verification-container" onClick={(e) => e.stopPropagation()}>
        {/* Close Button */}
        <button className="verification-close-btn" onClick={handleClose} disabled={isLoading}>
          <FaTimes />
        </button>

        {/* Header */}
        <div className="verification-header">
          <div className="verification-logo">
            <img src={logo} alt="Varta logo" />
          </div>
          <h2>Verify Your Email</h2>
          <p>
            We've sent a verification code to<br />
            <strong>{email}</strong>
          </p>
        </div>

        {/* OTP Input */}
        <div className="verification-otp-container">
          <div className="otp-inputs">
            {otp.map((digit, index) => (
              <input
                key={index}
                ref={(el) => (inputRefs.current[index] = el)}
                type="text"
                inputMode="numeric"
                maxLength={1}
                value={digit}
                onChange={(e) => handleOtpChange(index, e.target.value)}
                onKeyDown={(e) => handleKeyDown(index, e)}
                onPaste={handlePaste}
                className={`otp-input ${digit ? 'filled' : ''} ${error ? 'error' : ''} ${success ? 'success' : ''}`}
                disabled={isLoading || success}
                autoFocus={index === 0}
                aria-label={`OTP digit ${index + 1}`}
              />
            ))}
          </div>

          {/* Error Message */}
          {error && (
            <div className="verification-error">
              <FaTimes className="error-icon" />
              <span>{error}</span>
            </div>
          )}

          {/* Success Message */}
          {success && (
            <div className="verification-success">
              <MdVerified className="success-icon" />
              <span>Verification successful!</span>
            </div>
          )}
        </div>

        {/* Verify Button */}
        <button
          className="verify-btn"
          onClick={handleVerify}
          disabled={isLoading || success || otp.join('').length < 6}
        >
          {isLoading ? (
            <>
              <FaSpinner className="spinning" />
              Verifying...
            </>
          ) : success ? (
            <>
              <FaCheck />
              Verified
            </>
          ) : (
            <>
              <MdVerified />
              Verify Email
            </>
          )}
        </button>

        <div className="verification-actions">
          <button
            type="button"
            className="resend-btn"
            onClick={handleResendCode}
            disabled={isLoading || isResending || success}
          >
            {isResending ? (
              <>
                <FaSpinner className="spinning" />
                Sending...
              </>
            ) : (
              <>
                <FaEnvelope />
                Resend code
              </>
            )}
          </button>
        </div>

        {/* Footer Note */}
        <div className="verification-footer">
          <FaEnvelope className="footer-icon" />
          <span>Check your spam folder if you don't see the email</span>
        </div>
      </div>
    </div>
  );
};

export default EmailVerificationOverlay;