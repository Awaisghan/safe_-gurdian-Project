"use client";

import { useState } from "react";
import {
  Bell,
  Camera,
  Check,
  Eye,
  EyeOff,
  Lock,
  MapPin,
  Save,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import type { UserSettings } from "./types";

interface SettingsViewProps {
  settings: UserSettings;
  onSaveSettings: (updated: UserSettings) => Promise<{ ok: boolean; error?: string }>;
}

export default function SettingsView({ settings, onSaveSettings }: SettingsViewProps) {
  const [prevSettings, setPrevSettings] = useState<UserSettings>(settings);
  const [form, setForm] = useState<UserSettings>(settings);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState("");
  const [savedNotice, setSavedNotice] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordSaved, setPasswordSaved] = useState(false);
  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [passwords, setPasswords] = useState({ current: "", next: "", confirm: "" });
  const [pwError, setPwError] = useState("");

  if (settings !== prevSettings) {
    setPrevSettings(settings);
    setForm(settings);
  }

  const initials = form.fullName
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  async function persistSettings(next: UserSettings) {
    setSavingProfile(true);
    setProfileError("");
    const result = await onSaveSettings(next);
    setSavingProfile(false);
    if (!result.ok) {
      setProfileError(result.error ?? "Failed to update settings.");
      return;
    }
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2600);
  }

  function handleProfileSave(e: React.FormEvent) {
    e.preventDefault();
    void persistSettings(form);
  }

  async function handlePasswordSave(e: React.FormEvent) {
    e.preventDefault();
    if (!passwords.current || !passwords.next || !passwords.confirm) {
      setPwError("Please fill in all password fields.");
      return;
    }
    if (passwords.next !== passwords.confirm) {
      setPwError("New passwords do not match.");
      return;
    }
    setPwError("");
    setSavingPassword(true);
    try {
      const res = await fetch("/api/settings/password", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword: passwords.current,
          newPassword: passwords.next,
          confirmPassword: passwords.confirm,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setPwError(data.error ?? "Failed to update password.");
        return;
      }
      setPasswordSaved(true);
      setPasswords({ current: "", next: "", confirm: "" });
      setTimeout(() => setPasswordSaved(false), 2600);
    } catch {
      setPwError("Network error. Please try again.");
    } finally {
      setSavingPassword(false);
    }
  }

  return (
    <div className="dv-page">
      <div className="dv-header">
        <div>
          <span className="dv-eyebrow">Profile &amp; System Preferences</span>
          <h1>Account Settings</h1>
          <p>
            Update your personal profile, security credentials, notification channels, and SOS
            silent-mode preferences.
          </p>
        </div>
      </div>

      <div className="dv-settings-grid">
        {/* Profile Form */}
        <section className="dv-settings-card">
          <div className="dv-settings-head">
            <UserRound size={19} className="is-red-icon" />
            <h2>Personal Profile</h2>
          </div>

          <div className="dv-avatar-row">
            <span className="dv-settings-avatar">{initials || "SG"}</span>
            <div>
              <strong>{form.fullName}</strong>
              <small>@{form.username}</small>
            </div>
            <button type="button" className="dv-btn-xs is-ghost">
              <Camera size={14} /> Change Photo
            </button>
          </div>

          <form className="dv-form" onSubmit={handleProfileSave}>
            {profileError && <p className="dv-form-error">{profileError}</p>}
            <div className="dv-form-row">
              <label className="dv-field">
                <span>Full Name</span>
                <input
                  type="text"
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                />
              </label>

              <label className="dv-field">
                <span>Username</span>
                <input
                  type="text"
                  value={form.username}
                  onChange={(e) => setForm({ ...form, username: e.target.value })}
                />
              </label>
            </div>

            <div className="dv-form-row">
              <label className="dv-field">
                <span>Email Address</span>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </label>

              <label className="dv-field">
                <span>Phone Number</span>
                <input
                  type="tel"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                />
              </label>
            </div>

            <label className="dv-field">
              <span>Home / Campus Address</span>
              <input
                type="text"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
              />
            </label>

            <div className="dv-settings-save-row">
              <button type="submit" className="dv-btn-primary" disabled={savingProfile}>
                <Save size={16} />
                <span>{savingProfile ? "Saving..." : "Save Profile & Preferences"}</span>
              </button>
              {savedNotice && (
                <span className="dv-saved-toast">
                  <Check size={15} /> Settings updated!
                </span>
              )}
            </div>
          </form>
        </section>

        {/* Right Column: Notifications + SOS Mode + Password */}
        <div className="dv-settings-stack">
          {/* Notification Preferences */}
          <section className="dv-settings-card">
            <div className="dv-settings-head">
              <Bell size={19} className="is-red-icon" />
              <h2>Notification Preferences</h2>
            </div>

            <div className="dv-pref-list">
              <label className="dv-pref-item">
                <div>
                  <strong>SMS Emergency Alerts</strong>
                  <small>Send instant SMS fallback to primary contacts.</small>
                </div>
                <span className="dv-switch-label">
                  <input
                    type="checkbox"
                    checked={form.smsEnabled}
                    onChange={(e) => {
                      const next = { ...form, smsEnabled: e.target.checked };
                      setForm(next);
                      void persistSettings(next);
                    }}
                  />
                  <span className="dv-switch" />
                </span>
              </label>

              <label className="dv-pref-item">
                <div>
                  <strong>Email Notifications</strong>
                  <small>Deliver alert summary &amp; location link via email.</small>
                </div>
                <span className="dv-switch-label">
                  <input
                    type="checkbox"
                    checked={form.emailEnabled}
                    onChange={(e) => {
                      const next = { ...form, emailEnabled: e.target.checked };
                      setForm(next);
                      void persistSettings(next);
                    }}
                  />
                  <span className="dv-switch" />
                </span>
              </label>

              <label className="dv-pref-item">
                <div>
                  <strong>Push Notifications</strong>
                  <small>Real-time in-browser status &amp; acknowledgement updates.</small>
                </div>
                <span className="dv-switch-label">
                  <input
                    type="checkbox"
                    checked={form.pushEnabled}
                    onChange={(e) => {
                      const next = { ...form, pushEnabled: e.target.checked };
                      setForm(next);
                      void persistSettings(next);
                    }}
                  />
                  <span className="dv-switch" />
                </span>
              </label>
            </div>
          </section>

          {/* SOS Silent-Mode & Location Settings */}
          <section className="dv-settings-card">
            <div className="dv-settings-head">
              <ShieldCheck size={19} className="is-red-icon" />
              <h2>SOS &amp; Silent-Mode Settings</h2>
            </div>

            <div className="dv-pref-list">
              <label className="dv-pref-item">
                <div>
                  <strong>Default to Silent SOS Mode</strong>
                  <small>Hide loud visuals/alarms when triggering SOS discreetly.</small>
                </div>
                <span className="dv-switch-label">
                  <input
                    type="checkbox"
                    checked={form.silentModeDefault}
                    onChange={(e) => {
                      const next = { ...form, silentModeDefault: e.target.checked };
                      setForm(next);
                      void persistSettings(next);
                    }}
                  />
                  <span className="dv-switch" />
                </span>
              </label>

              <label className="dv-pref-item">
                <div>
                  <strong>
                    <MapPin size={13} /> Auto-Attach Location (With Permission)
                  </strong>
                  <small>Only collects GPS coordinates when browser permission is granted.</small>
                </div>
                <span className="dv-switch-label">
                  <input
                    type="checkbox"
                    checked={form.autoShareLocation}
                    onChange={(e) => {
                      const next = { ...form, autoShareLocation: e.target.checked };
                      setForm(next);
                      void persistSettings(next);
                    }}
                  />
                  <span className="dv-switch" />
                </span>
              </label>

              <label className="dv-field">
                <span>SOS Trigger Countdown</span>
                <select
                  value={form.countdownSeconds}
                  onChange={(e) => {
                    const next = {
                      ...form,
                      countdownSeconds: Number(e.target.value) as 0 | 3 | 5,
                    };
                    setForm(next);
                    void persistSettings(next);
                  }}
                >
                  <option value={0}>Instant (0 seconds)</option>
                  <option value={3}>3 seconds safety buffer</option>
                  <option value={5}>5 seconds safety buffer</option>
                </select>
              </label>
            </div>
          </section>

          {/* Change Password */}
          <section className="dv-settings-card">
            <div className="dv-settings-head">
              <Lock size={19} className="is-red-icon" />
              <h2>Change Password</h2>
            </div>

            <form className="dv-form" onSubmit={handlePasswordSave}>
              {pwError && <p className="dv-form-error">{pwError}</p>}

              <label className="dv-field">
                <span>Current Password</span>
                <div className="dv-pw-input">
                  <input
                    type={showCurrentPw ? "text" : "password"}
                    placeholder="Enter current password"
                    value={passwords.current}
                    onChange={(e) => setPasswords({ ...passwords, current: e.target.value })}
                  />
                  <button
                    type="button"
                    aria-label="Toggle current password"
                    onClick={() => setShowCurrentPw((p) => !p)}
                  >
                    {showCurrentPw ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </label>

              <div className="dv-form-row">
                <label className="dv-field">
                  <span>New Password</span>
                  <div className="dv-pw-input">
                    <input
                      type={showNewPw ? "text" : "password"}
                      placeholder="New password"
                      value={passwords.next}
                      onChange={(e) => setPasswords({ ...passwords, next: e.target.value })}
                    />
                    <button
                      type="button"
                      aria-label="Toggle new password"
                      onClick={() => setShowNewPw((p) => !p)}
                    >
                      {showNewPw ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </label>

                <label className="dv-field">
                  <span>Confirm Password</span>
                  <input
                    type="password"
                    placeholder="Confirm new password"
                    value={passwords.confirm}
                    onChange={(e) => setPasswords({ ...passwords, confirm: e.target.value })}
                  />
                </label>
              </div>

              <div className="dv-settings-save-row">
                <button type="submit" className="dv-btn-secondary" disabled={savingPassword}>
                  {savingPassword ? "Updating..." : "Update Password"}
                </button>
                {passwordSaved && (
                  <span className="dv-saved-toast">
                    <Check size={15} /> Password updated!
                  </span>
                )}
              </div>
            </form>
          </section>
        </div>
      </div>
    </div>
  );
}
