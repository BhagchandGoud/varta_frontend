import React from "react";
import { Link } from "react-router-dom";
import { FaArrowLeft, FaFileContract } from "react-icons/fa";
import "../css/legal.css";

const TermsOfService = () => (
  <main className="legal-page">
    <article className="legal-card">
      <header className="legal-header">
        <Link to="/register" className="legal-back"><FaArrowLeft /> Back to registration</Link>
        <div className="legal-title-row"><FaFileContract /><div><p className="legal-eyebrow">Varta</p><h1>Terms of Service</h1></div></div>
        <p className="legal-updated">Last updated: August 28, 2026</p>
      </header>
      <div className="legal-content">
        <p>These Terms of Service explain the rules for using Varta. By creating an account, you agree to use the service responsibly and lawfully.</p>
        <h2>Using Varta</h2>
        <p>Keep your account information accurate, protect your password, and do not share access to your account. You are responsible for activity performed through your account.</p>
        <h2>Respectful communication</h2>
        <p>Do not use Varta to harass, threaten, impersonate, spam, or distribute unlawful, abusive, or harmful content. We may restrict accounts that violate these rules.</p>
        <h2>Your content</h2>
        <p>You retain ownership of content you send. You give Varta permission to process and display that content only as needed to provide messaging, storage, and safety features.</p>
        <h2>Service availability</h2>
        <p>We work to keep Varta available, but features may change or be temporarily unavailable for maintenance, security, or technical reasons.</p>
        <h2>Account termination</h2>
        <p>You may stop using Varta at any time. We may suspend or terminate access when necessary to protect users or enforce these terms.</p>
        <h2>Contact</h2>
        <p>Questions about these terms can be sent to <a className="legal-contact" href="https://mail.google.com/mail/?view=cm&fs=1&to=varta.chat%40gmail.com" target="_blank" rel="noopener noreferrer">varta.chat@gmail.com</a>.</p>
      </div>
    </article>
  </main>
);

export default TermsOfService;
