// components/ProfileOverlay.jsx
import React, { useEffect, useRef, useState } from 'react';
import { FaTimes, FaUser, FaEnvelope, FaInfoCircle, FaImage } from 'react-icons/fa';
import toast from 'react-hot-toast';
import "../css/contact.css";

const fallbackAvatar = "https://i.pinimg.com/736x/db/ae/be/dbaebea70c8a97b1798792b00edd49c2.jpg";

const ProfileOverlay = ({ user, onClose, onSave, isSaving = false }) => {
  const [form, setForm] = useState({ username: "", profileImage: "", bio: "" });
  const imageInputRef = useRef(null);

  useEffect(() => {
    setForm({
      username: user?.username || "",
      profileImage: user?.profileImage || "",
      bio: user?.bio || "",
    });
  }, [user]);

  const updateField = (field) => (event) => {
    setForm((current) => ({ ...current, [field]: event.target.value }));
  };

  const handleImageSelect = (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";

    if (!file) return;
    if (!file.type.startsWith("image/")) {
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setForm((current) => ({ ...current, profileImage: reader.result }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const username = form.username.trim();

    if (!username) return;
    if (username.length < 3) {
      toast.error("Username must be at least 3 characters");
      return;
    }

    onSave?.({
      username,
      profileImage: form.profileImage.trim(),
      bio: form.bio.trim(),
    });
  };

  return (
    <div className="profile-overlay-backdrop" onClick={onClose}>
      <div className="profile-overlay-card" onClick={(e) => e.stopPropagation()}>
        <div className="profile-overlay-header">
          <h3>Profile</h3>
          <button className="profile-overlay-close" onClick={onClose}>
            <FaTimes />
          </button>
        </div>
        
        <form className="profile-overlay-content profile-edit-form" onSubmit={handleSubmit}>
          <div className="profile-overlay-avatar-wrapper">
            <img
              src={form.profileImage || fallbackAvatar}
              alt={form.username || "User"}
              className="profile-overlay-avatar"
              onError={(event) => { event.currentTarget.src = fallbackAvatar; }}
            />
          </div>
          
          <div className="profile-overlay-info">
            <div className="profile-overlay-field">
              <div className="profile-overlay-field-icon">
                <FaUser />
              </div>
              <div className="profile-overlay-field-content">
                <span className="profile-overlay-field-label">Name</span>
                <input
                  className="profile-edit-input"
                  value={form.username}
                  onChange={updateField("username")}
                  maxLength={50}
                  required
                  disabled={isSaving}
                />
              </div>
            </div>
            
            <div className="profile-overlay-field">
              <div className="profile-overlay-field-icon">
                <FaEnvelope />
              </div>
              <div className="profile-overlay-field-content">
                <span className="profile-overlay-field-label">Email</span>
                <span className="profile-overlay-field-value">{user?.email || "No email provided"}</span>
              </div>
            </div>
            
            <div className="profile-overlay-field">
              <div className="profile-overlay-field-icon">
                <FaInfoCircle />
              </div>
              <div className="profile-overlay-field-content">
                <label className="profile-overlay-field-label" htmlFor="profile-image-url">Profile image URL</label>
                <input
                  id="profile-image-url"
                  className="profile-edit-input"
                  type="text"
                  value={form.profileImage}
                  onChange={updateField("profileImage")}
                  placeholder="https://example.com/photo.jpg"
                  disabled={isSaving}
                />
                <input
                  ref={imageInputRef}
                  className="profile-image-file-input"
                  type="file"
                  accept="image/*"
                  onChange={handleImageSelect}
                  disabled={isSaving}
                />
                <button
                  type="button"
                  className="profile-image-select-button"
                  onClick={() => imageInputRef.current?.click()}
                  disabled={isSaving}
                >
                  <FaImage /> Choose image from device
                </button>
              </div>
            </div>

            <div className="profile-overlay-field">
              <div className="profile-overlay-field-icon"><FaInfoCircle /></div>
              <div className="profile-overlay-field-content">
                <label className="profile-overlay-field-label" htmlFor="profile-bio">Bio</label>
                <textarea
                  id="profile-bio"
                  className="profile-edit-input profile-edit-textarea"
                  value={form.bio}
                  onChange={updateField("bio")}
                  maxLength={250}
                  rows={3}
                  placeholder="Tell people a little about yourself"
                  disabled={isSaving}
                />
              </div>
            </div>
          </div>
          <div className="profile-edit-actions">
            <button type="button" className="profile-edit-cancel" onClick={onClose} disabled={isSaving}>Cancel</button>
            <button type="submit" className="profile-edit-save" disabled={isSaving || !form.username.trim()}>
              {isSaving ? "Saving..." : "Save changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ProfileOverlay;
