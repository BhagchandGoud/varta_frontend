import React from "react";
import { Link } from "react-router-dom";
import { FaArrowLeft, FaShieldAlt } from "react-icons/fa";
import "../css/legal.css";

const PrivacyPolicy = () => (
  <main className="legal-page">
    <article className="legal-card">
      <header className="legal-header">
        <Link to="/register" className="legal-back"><FaArrowLeft /> Back to registration</Link>
        <div className="legal-title-row"><FaShieldAlt /><div><p className="legal-eyebrow">Varta</p><h1>Privacy Policy</h1></div></div>
        <p className="legal-updated">Last updated: August 28, 2026</p>
      </header>
      <div className="legal-content">
        <p>This Privacy Policy describes how Varta handles information when you create an account, communicate with contacts, and use location-based discovery.</p>
        <h2>Information we collect</h2>
        <p>We collect account details such as username and email, messages and files you choose to send, profile information, and technical information needed to keep the service secure.</p>
        <h2>Location sharing</h2>
        <p>Location is optional. When you enable nearby discovery, we process your location to find nearby active users. You can stop sharing location from the discovery controls.</p>
        <h2>How we use information</h2>
        <p>We use information to provide messaging, deliver notifications, manage contacts, verify accounts, improve reliability, and prevent abuse. Uploaded media may be processed by our cloud storage provider.</p>
        <h2>Sharing and visibility</h2>
        <p>Your messages are delivered to the recipients you choose. Profile details may be visible to contacts and users you interact with. We do not sell personal information.</p>
        <h2>Retention and security</h2>
        <p>We retain information while your account is active or as needed for the service. We use authentication, access controls, and encrypted connections where supported, but no online service can guarantee absolute security.</p>
        <h2>Your choices</h2>
        <p>You can update profile information, stop optional location sharing, and contact the Varta team about account or privacy questions.</p>
        <h2>Contact</h2>
        <p>For privacy questions, contact <a className="legal-contact" href="https://mail.google.com/mail/?view=cm&fs=1&to=varta.chat%40gmail.com" target="_blank" rel="noopener noreferrer">varta.chat@gmail.com</a>.</p>
      </div>
    </article>
  </main>
);

export default PrivacyPolicy;
