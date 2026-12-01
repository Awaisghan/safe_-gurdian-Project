"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  Bell,
  BrainCircuit,
  CheckCircle2,
  EyeOff,
  Loader2,
  MapPin,
  Radio,
  ShieldAlert,
  ShieldCheck,
  Siren,
  XCircle,
} from "lucide-react";
import type {
  AlertRecord,
  AlertStatus,
  ConfidenceLevel,
  EmergencyContact,
  NotificationDelivery,
} from "./types";

interface SosViewProps {
  contacts: EmergencyContact[];
  defaultSilentMode: boolean;
  onRecordAlert: (alert: AlertRecord) => void;
}

const emergencyTypes = [
  "Personal Safety",
  "Late-Night Commute",
  "Medical Emergency",
  "Campus Threat",
  "Other",
];

const stateSteps: { key: AlertStatus; label: string }[] = [
  { key: "Validating", label: "Validating" },
  { key: "Analyzing", label: "AI Classification" },
  { key: "Pending", label: "Confirmation" },
  { key: "Notifying", label: "Notifying Contacts" },
  { key: "Resolved", label: "Final State" },
];

export default function SosView({
  contacts,
  defaultSilentMode,
  onRecordAlert,
}: SosViewProps) {
  const [silentMode, setSilentMode] = useState(defaultSilentMode);
  const [alertType, setAlertType] = useState("Personal Safety");
  const [description, setDescription] = useState("");
  const [locationPermission, setLocationPermission] = useState<"granted" | "prompt" | "denied">("prompt");
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [coordsText, setCoordsText] = useState("Detecting your current location...");
  const [placeName, setPlaceName] = useState<string | null>(null);

  const [activeAlertId, setActiveAlertId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [currentStatus, setCurrentStatus] = useState<AlertStatus | "Idle">("Idle");
  const [aiConfidence, setAiConfidence] = useState<ConfidenceLevel>("High");
  const [confidenceScore, setConfidenceScore] = useState(0);
  const [aiEngine, setAiEngine] = useState<"gemini" | "local" | null>(null);
  const [aiReasoning, setAiReasoning] = useState<string | null>(null);
  const [deliveries, setDeliveries] = useState<NotificationDelivery[]>([]);
  const [timeline, setTimeline] = useState<string[]>([]);

  const activeContacts = contacts.filter((c) => c.isActive);

  const requestBrowserLocation = useCallback(() => {
    if (typeof navigator !== "undefined" && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          const lat = pos.coords.latitude;
          const lng = pos.coords.longitude;
          const formattedCoords = `${lat.toFixed(4)}° N, ${lng.toFixed(4)}° E`;
          setLocationPermission("granted");
          setCoords({ lat, lng });
          setCoordsText(formattedCoords);

          try {
            const geoRes = await fetch(
              `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`,
            );
            if (geoRes.ok) {
              const geoData = (await geoRes.json()) as {
                address?: {
                  suburb?: string;
                  neighbourhood?: string;
                  city?: string;
                  town?: string;
                  state?: string;
                  country?: string;
                };
              };
              const addr = geoData.address;
              const area = addr?.suburb || addr?.neighbourhood;
              const city = addr?.city || addr?.town || addr?.state;
              const parts = [area, city, addr?.country].filter(Boolean);
              if (parts.length > 0) {
                const label = parts.join(", ");
                setPlaceName(label);
                setCoordsText(`${formattedCoords} (${label})`);
              }
            }
          } catch {
            // Keep formatted coordinates if reverse geocoding fails
          }
        },
        () => {
          setLocationPermission("denied");
          setCoords(null);
          setPlaceName(null);
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 },
      );
    }
  }, []);

  useEffect(() => {
    requestBrowserLocation();
  }, [requestBrowserLocation]);

  async function handleTriggerSos() {
    if (activeContacts.length === 0) {
      setCurrentStatus("Failed");
      setTimeline(["Validation failed: No active emergency contacts configured."]);
      return;
    }

    // Step 1: Validating
    setCurrentStatus("Validating");
    setDeliveries([]);
    setAiEngine(null);
    setAiReasoning(null);
    setTimeline(["Validating emergency input & active contacts..."]);
    setSubmitting(true);

    try {
      // Step 2: AI Classification (real-time call)
      setCurrentStatus("Analyzing");
      setTimeline((prev) => [...prev, "Running AI classification on your alert description..."]);

      const classifyRes = await fetch("/api/classify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          alertType,
          triggerSource: silentMode ? "Silent Mode" : "SOS Button",
          description: description.trim(),
        }),
      });

      let classifiedConfidence: ConfidenceLevel = "Medium";
      let classifiedScore = 70;
      let classifiedEngine: "gemini" | "local" = "local";
      let classifiedReasoning = "";

      if (classifyRes.ok) {
        const classifyData = (await classifyRes.json()) as {
          classification?: {
            confidence: ConfidenceLevel;
            confidenceScore: number;
            reasoning: string;
            engine: "gemini" | "local";
          };
        };
        if (classifyData.classification) {
          classifiedConfidence = classifyData.classification.confidence;
          classifiedScore = classifyData.classification.confidenceScore;
          classifiedEngine = classifyData.classification.engine;
          classifiedReasoning = classifyData.classification.reasoning;
        }
      }

      setAiConfidence(classifiedConfidence);
      setConfidenceScore(classifiedScore);
      setAiEngine(classifiedEngine);
      setAiReasoning(classifiedReasoning);

      const engineLabel = classifiedEngine === "gemini" ? "🧠 Gemini AI" : "🔧 Local Classifier";
      setTimeline((prev) => [
        ...prev,
        `${engineLabel}: ${classifiedConfidence} confidence (${classifiedScore}%) — ${classifiedReasoning}`,
      ]);

      // Step 3: Create alert with server-side classification
      const res = await fetch("/api/alerts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          alertType,
          triggerSource: silentMode ? "Silent Mode" : "SOS Button",
          description: description.trim(),
          latitude: locationPermission === "granted" ? (coords?.lat ?? null) : null,
          longitude: locationPermission === "granted" ? (coords?.lng ?? null) : null,
          locationLabel:
            locationPermission === "granted"
              ? (placeName ?? (coords ? `${coords.lat.toFixed(4)}° N, ${coords.lng.toFixed(4)}° E` : null))
              : null,
        }),
      });

      const data = (await res.json()) as { alert?: AlertRecord; error?: string };
      if (!res.ok || !data.alert) {
        setCurrentStatus("Failed");
        setTimeline((prev) => [...prev, data.error ?? "Failed to dispatch SOS alert."]);
        return;
      }

      const saved = data.alert;
      setActiveAlertId(saved.id);
      setCurrentStatus(saved.status);
      setAiConfidence(saved.aiConfidence);
      setConfidenceScore(saved.confidenceScore);
      setDeliveries(saved.notifications);
      setTimeline(saved.escalations.map((e) => e.message));
      onRecordAlert(saved);
    } catch {
      setCurrentStatus("Failed");
      setTimeline((prev) => [...prev, "Network error while sending SOS alert."]);
    } finally {
      setSubmitting(false);
    }
  }

  async function runAlertAction(
    action: "confirm" | "escalate" | "acknowledge" | "resolve" | "cancel",
  ) {
    if (!activeAlertId || submitting) return;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/alerts/${encodeURIComponent(activeAlertId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = (await res.json()) as { alert?: AlertRecord; error?: string };
      if (!res.ok || !data.alert) {
        setTimeline((prev) => [...prev, data.error ?? "Failed to update alert status."]);
        return;
      }
      const updated = data.alert;
      setCurrentStatus(updated.status);
      setDeliveries(updated.notifications);
      setTimeline(updated.escalations.map((e) => e.message));
      onRecordAlert(updated);
    } catch {
      setTimeline((prev) => [...prev, "Network error while updating alert."]);
    } finally {
      setSubmitting(false);
    }
  }

  function handleConfirmPending() {
    void runAlertAction("confirm");
  }

  function handleEscalate() {
    void runAlertAction("escalate");
  }

  function handleFinalize(finalStatus: "Acknowledged" | "Resolved" | "Cancelled") {
    const actionMap = {
      Acknowledged: "acknowledge",
      Resolved: "resolve",
      Cancelled: "cancel",
    } as const;
    void runAlertAction(actionMap[finalStatus]);
  }

  function resetTracker() {
    setActiveAlertId(null);
    setCurrentStatus("Idle");
    setDeliveries([]);
    setTimeline([]);
    setAiEngine(null);
    setAiReasoning(null);
  }

  return (
    <div className="dv-page">
      <div className="dv-header">
        <div>
          <span className="dv-eyebrow">Silent & Panic Emergency Alert</span>
          <h1>SOS Emergency &amp; Live Tracker</h1>
          <p>
            Trigger an immediate or discreet silent alert. Track real-time AI classification,
            contact notifications, and escalation status.
          </p>
        </div>

        <label className="dv-silent-toggle">
          <input
            type="checkbox"
            checked={silentMode}
            onChange={(e) => setSilentMode(e.target.checked)}
          />
          <EyeOff size={16} />
          <span>{silentMode ? "Silent Mode ON" : "Standard SOS Mode"}</span>
        </label>
      </div>

      <div className="dv-sos-layout">
        {/* Left: Trigger Controls */}
        <section className={`dv-sos-panel ${silentMode ? "is-silent" : ""}`}>
          <div className="dv-sos-panel-head">
            <span className="dv-sos-badge">
              {silentMode ? <EyeOff size={15} /> : <Siren size={15} />}
              {silentMode ? "Discreet Silent Trigger" : "Panic SOS Trigger"}
            </span>
            <span className="dv-active-contacts-pill">
              {activeContacts.length} Active Contacts Ready
            </span>
          </div>

          <div className="dv-form">
            <label className="dv-field">
              <span>Emergency Category</span>
              <select value={alertType} onChange={(e) => setAlertType(e.target.value)}>
                {emergencyTypes.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </label>

            <label className="dv-field">
              <span>Optional Emergency Note</span>
              <textarea
                rows={3}
                placeholder="Briefly describe your situation (optional)..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </label>

            {/* Browser Location Permission (REQ-11) */}
            <div className="dv-location-box">
              <div className="dv-location-box-top">
                <div>
                  <strong>
                    <MapPin size={15} /> Browser Location Permission
                  </strong>
                  <small>
                    {locationPermission === "granted"
                      ? `Permitted: ${coordsText}`
                      : locationPermission === "denied"
                      ? "Denied — location will NOT be shared (REQ-11)."
                      : "Permission required to attach live coordinates."}
                  </small>
                </div>
                <span
                  className={`dv-perm-pill ${
                    locationPermission === "granted"
                      ? "is-green"
                      : locationPermission === "denied"
                      ? "is-red"
                      : "is-amber"
                  }`}
                >
                  {locationPermission.toUpperCase()}
                </span>
              </div>
              <div className="dv-location-box-actions">
                <button type="button" className="dv-btn-xs" onClick={requestBrowserLocation}>
                  Check / Grant Browser Location
                </button>
                <button
                  type="button"
                  className="dv-btn-xs is-ghost"
                  onClick={() =>
                    setLocationPermission((prev) => (prev === "granted" ? "denied" : "granted"))
                  }
                >
                  Simulate {locationPermission === "granted" ? "Deny" : "Grant"}
                </button>
              </div>
            </div>


            <button
              type="button"
              className={`dv-sos-action-btn ${silentMode ? "is-silent" : ""}`}
              onClick={handleTriggerSos}
              disabled={currentStatus === "Validating" || currentStatus === "Analyzing"}
            >
              {silentMode ? <EyeOff size={20} /> : <Bell size={20} fill="#FFFFFF" />}
              <span>{silentMode ? "Send Discreet Silent Alert" : "Trigger Emergency SOS"}</span>
            </button>
          </div>
        </section>

        {/* Right: Live SRS State Transition Tracker */}
        <section className="dv-tracker-panel">
          <div className="dv-tracker-head">
            <div>
              <h2>
                <Radio size={18} className="is-red-icon" /> Live Alert Status Tracker
              </h2>
              <small>Follows SRS State Transition &amp; Escalation Rules</small>
            </div>
            {currentStatus !== "Idle" && (
              <button type="button" className="dv-btn-xs is-ghost" onClick={resetTracker}>
                Reset
              </button>
            )}
          </div>

          {/* State Pipeline */}
          <div className="dv-state-pipeline">
            {stateSteps.map((step, idx) => {
              const stepReached =
                currentStatus !== "Idle" &&
                (currentStatus === step.key ||
                  (currentStatus === "Analyzing" && idx === 0) ||
                  (currentStatus === "Pending" && idx <= 2) ||
                  (["Notifying", "Escalating"].includes(currentStatus) && idx <= 3) ||
                  (["Acknowledged", "Resolved", "Cancelled"].includes(currentStatus) && idx <= 4));

              return (
                <div key={step.key} className={`dv-state-node ${stepReached ? "is-active" : ""}`}>
                  <span className="dv-state-dot">
                    {stepReached ? <CheckCircle2 size={15} /> : idx + 1}
                  </span>
                  <small>{step.label}</small>
                </div>
              );
            })}
          </div>

          {currentStatus === "Idle" ? (
            <div className="dv-tracker-idle">
              <ShieldCheck size={38} />
              <h3>System Ready &amp; Monitoring</h3>
              <p>
                Trigger an SOS or Silent Alert on the left to preview the live validation, AI
                classification, contact notification, and escalation workflow.
              </p>
            </div>
          ) : (
            <div className="dv-tracker-active">
              <div className="dv-tracker-status-banner">
                <div>
                  <span className="dv-status-label">Current State:</span>
                  <strong>{currentStatus}</strong>
                </div>
                <span className="dv-ai-badge">
                  <BrainCircuit size={14} /> {aiEngine === "gemini" ? "Gemini" : "Local"}: {aiConfidence} ({confidenceScore}%)
                </span>
              </div>

              {/* AI Reasoning Display */}
              {aiReasoning && (
                <div className="dv-confirm-box" style={{ borderLeftColor: aiConfidence === "High" ? "#d01925" : aiConfidence === "Medium" ? "#e69500" : "#6b7280" }}>
                  <BrainCircuit size={20} />
                  <div>
                    <strong>AI Classification Reasoning</strong>
                    <p>{aiReasoning}</p>
                  </div>
                </div>
              )}

              {/* Medium Confidence Confirmation Prompt */}
              {currentStatus === "Pending" && (
                <div className="dv-confirm-box">
                  <AlertTriangle size={20} />
                  <div>
                    <strong>Awaiting User Confirmation</strong>
                    <p>
                      AI detected Medium confidence. Confirm to notify your emergency contacts or
                      cancel if this was unintentional.
                    </p>
                    <div className="dv-confirm-actions">
                      <button type="button" className="dv-btn-primary" onClick={handleConfirmPending}>
                        Confirm Emergency
                      </button>
                      <button
                        type="button"
                        className="dv-btn-secondary"
                        onClick={() => handleFinalize("Cancelled")}
                      >
                        Cancel Alert
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Active Notification / Escalation Controls */}
              {(currentStatus === "Notifying" || currentStatus === "Escalating") && (
                <div className="dv-escalation-controls">
                  <button type="button" className="dv-btn-xs" onClick={handleEscalate}>
                    Simulate No Response → Escalate
                  </button>
                  <button
                    type="button"
                    className="dv-btn-xs is-green"
                    onClick={() => handleFinalize("Acknowledged")}
                  >
                    Contact Responded (Acknowledge)
                  </button>
                  <button
                    type="button"
                    className="dv-btn-xs is-navy"
                    onClick={() => handleFinalize("Resolved")}
                  >
                    Mark Resolved
                  </button>
                </div>
              )}

              {/* Per-Contact Delivery Table */}
              {deliveries.length > 0 && (
                <div className="dv-deliveries">
                  <h3>Notification Delivery Status</h3>
                  <ul>
                    {deliveries.map((d, i) => (
                      <li key={`${d.contactId}-${i}`}>
                        <div>
                          <strong>{d.contactName}</strong>
                          <small>{d.channel} Channel</small>
                        </div>
                        <span className="dv-delivery-pill is-delivered">
                          {d.status === "Pending" ? <Loader2 size={13} /> : <CheckCircle2 size={13} />}
                          {d.status} • {d.timestamp}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Event Log */}
              <div className="dv-event-log">
                <h3>Workflow Log</h3>
                <ul>
                  {timeline.map((entry, idx) => (
                    <li key={idx}>
                      {currentStatus === "Failed" || currentStatus === "Cancelled" ? (
                        <XCircle size={14} />
                      ) : (
                        <ShieldAlert size={14} />
                      )}
                      <span>{entry}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
