"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { logout } from "@/lib/auth-actions";
import {
  Activity,
  ArrowRight,
  Bell,
  Calendar,
  Check,
  ChevronDown,
  Clock,
  History,
  Home,
  Info,
  Lock,
  LogOut,
  MapPin,
  Menu,
  Search,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Siren,
  Users,
  Zap,
} from "lucide-react";
import ContactsView from "./dashboard/contacts-view";
import HistoryView from "./dashboard/history-view";
import SettingsView from "./dashboard/settings-view";
import SosView from "./dashboard/sos-view";
import {
  defaultUserSettings,
  type AlertRecord,
  type EmergencyContact,
  type UserSettings,
} from "./dashboard/types";

const navItems = [
  { id: "dashboard", label: "Dashboard", icon: Home },
  { id: "contacts", label: "Emergency Contacts", icon: Users },
  { id: "sos", label: "SOS Emergency", icon: Siren },
  { id: "history", label: "Alert History", icon: History },
  { id: "settings", label: "Settings", icon: Settings },
  { id: "privacy", label: "Privacy & Security", icon: ShieldCheck },
] as const;

type NavId = (typeof navItems)[number]["id"];

const validNavIds = new Set<string>(navItems.map((item) => item.id));

function subscribeHash(callback: () => void) {
  window.addEventListener("hashchange", callback);
  window.addEventListener("popstate", callback);
  return () => {
    window.removeEventListener("hashchange", callback);
    window.removeEventListener("popstate", callback);
  };
}

function getHashSnapshot(): NavId {
  const hash = window.location.hash.replace(/^#/, "");
  return validNavIds.has(hash) ? (hash as NavId) : "dashboard";
}

function getServerHashSnapshot(): NavId {
  return "dashboard";
}

const subscribeNoop = () => () => {};
function getGeoSupportedSnapshot(): boolean {
  return typeof navigator !== "undefined" && !!navigator.geolocation;
}
function getGeoSupportedServerSnapshot(): boolean {
  return true;
}

function SafeGuardianLogoMark({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 64 72"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M32 3L6 13.5V33.5C6 51.2 17.1 63.8 32 69C46.9 63.8 58 51.2 58 33.5V13.5L32 3Z"
        fill="#D01925"
      />
      <path
        d="M32 7.5L10.5 16.2V33.5C10.5 48.6 19.7 59.5 32 64.2C44.3 59.5 53.5 48.6 53.5 33.5V16.2L32 7.5Z"
        fill="#12223D"
      />
      <path
        d="M32 10.2L13 17.9V33.5C13 47 21.1 56.8 32 61.1C42.9 56.8 51 47 51 33.5V17.9L32 10.2Z"
        stroke="rgba(255,255,255,0.28)"
        strokeWidth="1.2"
      />
      <circle cx="32" cy="26.5" r="7.2" fill="#FFFFFF" />
      <path
        d="M19.5 46.5C19.5 39.8 25.1 35.5 32 35.5C38.9 35.5 44.5 39.8 44.5 46.5V48.5H19.5V46.5Z"
        fill="#FFFFFF"
      />
      <path d="M30.6 35.8H33.4L34.2 46.5L32 48.5L29.8 46.5L30.6 35.8Z" fill="#D01925" />
    </svg>
  );
}

interface DashboardShellProps {
  initialUser?: {
    fullName: string;
    email: string;
  };
}

export default function DashboardShell({ initialUser }: DashboardShellProps) {
  const activeNav = useSyncExternalStore(
    subscribeHash,
    getHashSnapshot,
    getServerHashSnapshot,
  );
  const [sidebarOpen, setSidebarOpen] = useState(false);

  function navigateTo(id: NavId) {
    const targetUrl = id === "dashboard" ? window.location.pathname : `#${id}`;
    const targetHash = id === "dashboard" ? "" : `#${id}`;
    if (window.location.hash !== targetHash) {
      window.history.pushState(null, "", targetUrl);
      window.dispatchEvent(new HashChangeEvent("hashchange"));
    }
  }

  const [contacts, setContacts] = useState<EmergencyContact[]>([]);
  const [contactsLoading, setContactsLoading] = useState(true);
  const [alerts, setAlerts] = useState<AlertRecord[]>([]);
  const [alertsLoading, setAlertsLoading] = useState(true);
  const [userSettings, setUserSettings] = useState<UserSettings>(() => ({
    ...defaultUserSettings,
    ...(initialUser
      ? { fullName: initialUser.fullName, email: initialUser.email }
      : {}),
  }));

  // Live location state
  const [liveCoords, setLiveCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [geoDenied, setGeoDenied] = useState(false);
  const [locationUpdated, setLocationUpdated] = useState("Just now");
  const geoSupported = useSyncExternalStore(
    subscribeNoop,
    getGeoSupportedSnapshot,
    getGeoSupportedServerSnapshot,
  );
  const locationStatus: "granted" | "denied" | "detecting" =
    liveCoords ? "granted" : !geoSupported || geoDenied ? "denied" : "detecting";
  const locationLabel = liveCoords
    ? `${liveCoords.lat.toFixed(4)}° N, ${liveCoords.lng.toFixed(4)}° E`
    : !geoSupported
      ? "Geolocation not supported"
      : geoDenied
        ? "Location permission denied"
        : "Detecting...";

  useEffect(() => {
    let active = true;
    async function loadDashboardData() {
      try {
        const [contactsRes, alertsRes, settingsRes] = await Promise.all([
          fetch("/api/contacts"),
          fetch("/api/alerts"),
          fetch("/api/settings"),
        ]);

        if (contactsRes.ok) {
          const data = (await contactsRes.json()) as { contacts?: EmergencyContact[] };
          if (active && Array.isArray(data.contacts)) {
            setContacts(data.contacts);
          }
        }

        if (alertsRes.ok) {
          const data = (await alertsRes.json()) as { alerts?: AlertRecord[] };
          if (active && Array.isArray(data.alerts)) {
            setAlerts(data.alerts);
          }
        }

        if (settingsRes.ok) {
          const data = (await settingsRes.json()) as { settings?: UserSettings };
          if (active && data.settings) {
            setUserSettings(data.settings);
          }
        }
      } catch (err) {
        console.error("Failed to load dashboard data:", err);
      } finally {
        if (active) {
          setContactsLoading(false);
          setAlertsLoading(false);
        }
      }
    }
    loadDashboardData();
    return () => {
      active = false;
    };
  }, []);

  // Live browser geolocation
  useEffect(() => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      return;
    }

    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        setGeoDenied(false);
        setLiveCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setLocationUpdated(
          new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        );
      },
      () => {
        setGeoDenied(true);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 },
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, []);

  const initials = userSettings.fullName
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  async function handleAddContact(
    newContact: Omit<EmergencyContact, "id">,
  ): Promise<{ ok: boolean; error?: string }> {
    try {
      const res = await fetch("/api/contacts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newContact),
      });
      const data = (await res.json()) as { contact?: EmergencyContact; error?: string };
      if (!res.ok || !data.contact) {
        return { ok: false, error: data.error ?? "Failed to add contact." };
      }
      setContacts((prev) => [data.contact!, ...prev]);
      return { ok: true };
    } catch {
      return { ok: false, error: "Network error. Please try again." };
    }
  }

  async function handleUpdateContact(
    updated: EmergencyContact,
  ): Promise<{ ok: boolean; error?: string }> {
    try {
      const { id, ...payload } = updated;
      const res = await fetch(`/api/contacts/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { contact?: EmergencyContact; error?: string };
      if (!res.ok || !data.contact) {
        return { ok: false, error: data.error ?? "Failed to update contact." };
      }
      setContacts((prev) => prev.map((c) => (c.id === id ? data.contact! : c)));
      return { ok: true };
    } catch {
      return { ok: false, error: "Network error. Please try again." };
    }
  }

  async function handleDeleteContact(
    id: string,
  ): Promise<{ ok: boolean; error?: string }> {
    try {
      const res = await fetch(`/api/contacts/${id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        return { ok: false, error: data.error ?? "Failed to delete contact." };
      }
      setContacts((prev) => prev.filter((c) => c.id !== id));
      return { ok: true };
    } catch {
      return { ok: false, error: "Network error. Please try again." };
    }
  }

  function handleRecordAlert(newAlert: AlertRecord) {
    setAlerts((prev) => {
      const exists = prev.some((a) => a.id === newAlert.id);
      if (exists) {
        return prev.map((a) => (a.id === newAlert.id ? newAlert : a));
      }
      return [newAlert, ...prev];
    });
  }

  async function handleSaveSettings(
    updated: UserSettings,
  ): Promise<{ ok: boolean; error?: string }> {
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updated),
      });
      const data = (await res.json()) as { settings?: UserSettings; error?: string };
      if (!res.ok || !data.settings) {
        return { ok: false, error: data.error ?? "Failed to save settings." };
      }
      setUserSettings(data.settings);
      return { ok: true };
    } catch {
      return { ok: false, error: "Network error. Please try again." };
    }
  }

  const activeAlertsCount = alerts.filter((a) =>
    ["Validating", "Analyzing", "Pending", "Notifying", "Escalating"].includes(a.status)
  ).length;

  return (
    <div className="dash-shell">
      {sidebarOpen && (
        <button
          type="button"
          className="dash-backdrop"
          aria-label="Close sidebar"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Left Dark Navy Sidebar */}
      <aside className={`dash-sidebar ${sidebarOpen ? "is-open" : ""}`} aria-label="Dashboard navigation">
        <div className="dash-sidebar-top">
          <Link href="/" className="dash-brand">
            <SafeGuardianLogoMark className="dash-brand-logo" />
            <span className="dash-brand-name">
              Safe <span>Guardian</span>
            </span>
            <span className="dash-brand-sub">Emergency Alert System</span>
          </Link>

          <nav className="dash-nav">
            {navItems.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                className={`dash-nav-item ${activeNav === id ? "is-active" : ""}`}
                onClick={() => {
                  navigateTo(id);
                  setSidebarOpen(false);
                }}
              >
                <Icon size={18} strokeWidth={2} />
                <span>{label}</span>
              </button>
            ))}

            <div className="dash-nav-divider" />

            <form action={logout}>
              <button type="submit" className="dash-nav-item dash-logout">
                <LogOut size={18} strokeWidth={2} />
                <span>Log Out</span>
              </button>
            </form>
          </nav>
        </div>

        <div className="dash-priority-card">
          <div className="dash-priority-icon">
            <ShieldCheck size={24} strokeWidth={2} />
          </div>
          <strong>Your Safety</strong>
          <strong>Our Priority</strong>
          <small>Stay alert. Stay safe.</small>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="dash-main">
        {/* Top Header */}
        <header className="dash-topbar">
          <div className="dash-topbar-left">
            <button
              type="button"
              className="dash-menu-btn"
              aria-label="Open menu"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu size={20} />
            </button>

            <label className="dash-search">
              <Search size={17} strokeWidth={2} />
              <input type="search" placeholder="Search anything..." aria-label="Search anything" />
            </label>
          </div>

          <div className="dash-topbar-right">
            <button
              type="button"
              className="dash-notif-btn"
              aria-label="Notifications (2 unread)"
              onClick={() => navigateTo("history")}
            >
              <Bell size={20} strokeWidth={1.9} />
              <span className="dash-notif-badge">2</span>
            </button>

            <button
              type="button"
              className="dash-profile-pill"
              onClick={() => navigateTo("settings")}
            >
              <span className="dash-avatar" aria-hidden="true">
                {initials || "MA"}
              </span>
              <span className="dash-profile-meta">
                <strong>{userSettings.fullName}</strong>
                <small>
                  <span className="dash-online-dot" />
                  Online
                </small>
              </span>
              <ChevronDown size={16} className="dash-profile-chevron" />
            </button>
          </div>
        </header>

        {/* Active View Content */}
        <main className="dash-content">
          {activeNav === "dashboard" && (
            <>
              {/* Welcome Hero Banner */}
              <section className="dash-welcome-banner" aria-label="Welcome banner">
                <div className="dash-welcome-left">
                  <div className="dash-welcome-shield">
                    <ShieldCheck size={30} strokeWidth={2.1} />
                  </div>
                  <div>
                    <h1>
                      Welcome Back,
                      <br />
                      <span>{userSettings.fullName}!</span>
                    </h1>
                    <p>
                      Your safety is our priority. In case of emergency,
                      <br className="dash-hide-sm" /> press the SOS button or contact your trusted
                      people.
                    </p>
                  </div>
                </div>

                <div className="dash-welcome-script" aria-hidden="true">
                  <span>Be Safe,</span>
                  <span>Always</span>
                  <svg viewBox="0 0 140 16" fill="none">
                    <path
                      d="M6 12C44 4 95 2 134 7"
                      stroke="#D01925"
                      strokeWidth="3.2"
                      strokeLinecap="round"
                    />
                  </svg>
                </div>
              </section>

              {/* 4 Stat Cards Row */}
              <section className="dash-stats-grid" aria-label="Safety summary statistics">
                <article className="dash-stat-card">
                  <div className="dash-stat-icon is-red">
                    <Users size={22} strokeWidth={2} />
                  </div>
                  <div className="dash-stat-body">
                    <span className="dash-stat-label">Emergency Contacts</span>
                    <strong className="dash-stat-value is-red">{contacts.length}</strong>
                    <button
                      type="button"
                      className="dash-stat-link is-red"
                      onClick={() => navigateTo("contacts")}
                    >
                      Manage <ArrowRight size={13} />
                    </button>
                  </div>
                </article>

                <article className="dash-stat-card">
                  <div className="dash-stat-icon is-blue">
                    <MapPin size={22} strokeWidth={2} />
                  </div>
                  <div className="dash-stat-body">
                    <span className="dash-stat-label">Location Status</span>
                    <strong className="dash-stat-value is-green">
                      {userSettings.autoShareLocation ? "Shared" : "Paused"}{" "}
                      <span className="dash-status-dot" />
                    </strong>
                    <button
                      type="button"
                      className="dash-stat-link"
                      onClick={() => navigateTo("sos")}
                    >
                      View Details <ArrowRight size={13} />
                    </button>
                  </div>
                </article>

                <article className="dash-stat-card">
                  <div className="dash-stat-icon is-purple">
                    <ShieldCheck size={22} strokeWidth={2} />
                  </div>
                  <div className="dash-stat-body">
                    <span className="dash-stat-label">Active Alerts</span>
                    <strong className="dash-stat-value">{activeAlertsCount}</strong>
                    <button
                      type="button"
                      className="dash-stat-link"
                      onClick={() => navigateTo("history")}
                    >
                      View History <ArrowRight size={13} />
                    </button>
                  </div>
                </article>

                <article className="dash-stat-card">
                  <div className="dash-stat-icon is-green">
                    <Calendar size={22} strokeWidth={2} />
                  </div>
                  <div className="dash-stat-body">
                    <span className="dash-stat-label">Last Alert</span>
                    <strong className="dash-stat-value">
                      {alerts[0] ? alerts[0].status : "N/A"}
                    </strong>
                    <span className="dash-stat-muted">
                      {alerts[0] ? alerts[0].id : "-"}
                    </span>
                  </div>
                </article>
              </section>

              {/* Middle 3-Column Section */}
              <section className="dash-middle-grid">
                {/* SOS Emergency Help Card */}
                <article className="dash-sos-card" aria-label="Emergency SOS trigger">
                  <div className="dash-sos-orb-wrap">
                    <button
                      type="button"
                      className="dash-sos-orb"
                      onClick={() => navigateTo("sos")}
                      aria-label="Open SOS Emergency screen"
                    >
                      <Bell size={28} fill="#FFFFFF" strokeWidth={1.8} />
                      <strong>SOS</strong>
                    </button>
                  </div>

                  <h2>Emergency Help</h2>
                  <p>
                    Tap to send an instant alert
                    <br />
                    with your live location.
                  </p>

                  <button
                    type="button"
                    className="dash-sos-trigger-btn"
                    onClick={() => navigateTo("sos")}
                  >
                    <Zap size={16} fill="#D01925" color="#D01925" />
                    <span>Trigger SOS</span>
                  </button>
                </article>

                {/* Your Location Card */}
                <article className="dash-panel dash-location-card" aria-label="Your current location">
                  <div className="dash-panel-header">
                    <div className="dash-panel-title">
                      <MapPin size={18} className="is-red-icon" />
                      <h2>Your Location</h2>
                    </div>
                    <span className={`dash-live-pill ${locationStatus === "denied" ? "is-denied" : ""}`}>
                      <span className="dash-live-dot" />
                      {locationStatus === "detecting" ? "Detecting..." : locationStatus === "granted" ? "Live" : "Denied"}
                    </span>
                  </div>

                  <div className="dash-map-frame">
                    {locationStatus === "granted" && liveCoords ? (
                      <iframe
                        title="Live Location Map"
                        className="dash-map-iframe"
                        src={`https://www.openstreetmap.org/export/embed.html?bbox=${liveCoords.lng - 0.01}%2C${liveCoords.lat - 0.008}%2C${liveCoords.lng + 0.01}%2C${liveCoords.lat + 0.008}&layer=mapnik&marker=${liveCoords.lat}%2C${liveCoords.lng}`}
                        style={{ border: 0, width: "100%", height: "100%", borderRadius: "inherit" }}
                      />
                    ) : (
                      <>
                        <div className="dash-map-pulse" />
                        <div className="dash-map-pin">
                          <MapPin size={26} fill="#D91E2A" color="#FFFFFF" strokeWidth={1.8} />
                        </div>
                      </>
                    )}
                  </div>

                  <div className="dash-location-footer">
                    <span>
                      <MapPin size={15} className="is-red-icon" />
                      {locationLabel}
                    </span>
                    <span>
                      <Clock size={14} />
                      Last Updated: {locationUpdated}
                    </span>
                  </div>
                </article>

                {/* Recent Activity Card */}
                <article className="dash-panel dash-activity-card" aria-label="Recent activity">
                  <div className="dash-panel-header">
                    <div className="dash-panel-title">
                      <Activity size={18} className="is-red-icon" />
                      <h2>Recent Activity</h2>
                    </div>
                    <button
                      type="button"
                      className="dash-view-all"
                      onClick={() => navigateTo("history")}
                    >
                      View All <ArrowRight size={13} />
                    </button>
                  </div>

                  <ul className="dash-activity-list">
                    <li>
                      <span className="dash-timeline-dot is-red" />
                      <span className="dash-activity-badge is-red">
                        <Bell size={15} fill="#FFFFFF" />
                      </span>
                      <div className="dash-activity-copy">
                        <div className="dash-activity-top">
                          <strong>Alert Status</strong>
                          <time>{alerts[0] ? alerts[0].createdAt : "Just now"}</time>
                        </div>
                        <p>
                          {alertsLoading
                            ? "Checking alert status..."
                            : alerts[0]
                              ? `${alerts[0].id} (${alerts[0].alertType}) — ${alerts[0].status}`
                              : "No active alerts at the moment."}
                        </p>
                      </div>
                    </li>

                    <li>
                      <span className="dash-timeline-dot is-navy" />
                      <span className="dash-activity-badge is-green">
                        <Check size={15} strokeWidth={2.6} />
                      </span>
                      <div className="dash-activity-copy">
                        <div className="dash-activity-top">
                          <strong>Contacts Updated</strong>
                          <time>2 hours ago</time>
                        </div>
                        <p>Your emergency contacts has been updated.</p>
                      </div>
                    </li>

                    <li>
                      <span className="dash-timeline-dot is-blue" />
                      <span className="dash-activity-badge is-blue">
                        <Info size={15} />
                      </span>
                      <div className="dash-activity-copy">
                        <div className="dash-activity-top">
                          <strong>Location Shared</strong>
                          <time>3 hours ago</time>
                        </div>
                        <p>Your location is now being shared.</p>
                      </div>
                    </li>
                  </ul>
                </article>
              </section>

              {/* Bottom Safety Tips Bar */}
              <section className="dash-tips-bar" aria-label="Safety tips">
                <div className="dash-tips-lead">
                  <span className="dash-tips-lead-icon">
                    <ShieldAlert size={18} />
                  </span>
                  <div>
                    <strong>Safety Tips</strong>
                    <small>Simple steps to stay safer every day.</small>
                  </div>
                </div>

                <div className="dash-tips-items">
                  <div className="dash-tip-item">
                    <Users size={18} />
                    <span>
                      Keep trusted
                      <br />
                      contacts handy
                    </span>
                  </div>

                  <span className="dash-tip-divider" aria-hidden="true" />

                  <div className="dash-tip-item">
                    <MapPin size={18} />
                    <span>
                      Share your location
                      <br />
                      when in danger
                    </span>
                  </div>

                  <span className="dash-tip-divider" aria-hidden="true" />

                  <div className="dash-tip-item">
                    <ShieldCheck size={18} />
                    <span>
                      Use SOS button
                      <br />
                      if needed
                    </span>
                  </div>
                </div>

                <div className="dash-tips-cta">
                  <span className="dash-tips-cta-shield">
                    <ShieldCheck size={24} strokeWidth={2.1} />
                  </span>
                  <div className="dash-tips-cta-text">
                    <strong>Stay Alert. Stay Safe.</strong>
                    <svg viewBox="0 0 155 10" fill="none" aria-hidden="true">
                      <path
                        d="M2 7C48 2 104 2 152 6"
                        stroke="#D01925"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                      />
                    </svg>
                  </div>
                </div>
              </section>
            </>
          )}

          {activeNav === "contacts" && (
            <ContactsView
              contacts={contacts}
              isLoading={contactsLoading}
              onAddContact={handleAddContact}
              onUpdateContact={handleUpdateContact}
              onDeleteContact={handleDeleteContact}
            />
          )}

          {activeNav === "sos" && (
            <SosView
              contacts={contacts}
              defaultSilentMode={userSettings.silentModeDefault}
              onRecordAlert={handleRecordAlert}
            />
          )}

          {activeNav === "history" && <HistoryView alerts={alerts} />}

          {activeNav === "settings" && (
            <SettingsView settings={userSettings} onSaveSettings={handleSaveSettings} />
          )}

          {activeNav === "privacy" && (
            <div className="dv-page">
              <div className="dv-header">
                <div>
                  <span className="dv-eyebrow">Privacy &amp; Data Protection</span>
                  <h1>Privacy &amp; Security</h1>
                  <p>
                    Safe Guardian collects only information required for emergency alerts and never
                    shares your location without explicit browser permission.
                  </p>
                </div>
                <button
                  type="button"
                  className="dv-btn-primary"
                  onClick={() => navigateTo("settings")}
                >
                  <Settings size={16} />
                  <span>Manage in Settings</span>
                </button>
              </div>

              <div className="dv-mini-stats">
                <div className="dv-mini-stat">
                  <span className="dv-mini-icon is-green">
                    <Lock size={18} />
                  </span>
                  <div>
                    <strong>Protected</strong>
                    <small>One-Way Password Hashing</small>
                  </div>
                </div>
                <div className="dv-mini-stat">
                  <span className="dv-mini-icon is-blue">
                    <MapPin size={18} />
                  </span>
                  <div>
                    <strong>Permission-Only</strong>
                    <small>Browser Location Access (REQ-11)</small>
                  </div>
                </div>
                <div className="dv-mini-stat">
                  <span className="dv-mini-icon is-red">
                    <ShieldCheck size={18} />
                  </span>
                  <div>
                    <strong>Authorized Only</strong>
                    <small>Contacts &amp; History Access (REQ-08)</small>
                  </div>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
