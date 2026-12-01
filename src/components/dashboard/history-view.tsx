"use client";

import { useState } from "react";
import {
  BrainCircuit,
  CheckCircle2,
  Clock,
  Eye,
  History,
  MapPin,
  Search,
  ShieldAlert,
  X,
} from "lucide-react";
import type { AlertRecord, AlertStatus } from "./types";

interface HistoryViewProps {
  alerts: AlertRecord[];
}

export default function HistoryView({ alerts }: HistoryViewProps) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"All" | AlertStatus>("All");
  const [selectedAlert, setSelectedAlert] = useState<AlertRecord | null>(null);

  const filteredAlerts = alerts.filter((alert) => {
    const matchesSearch =
      alert.id.toLowerCase().includes(search.toLowerCase()) ||
      alert.alertType.toLowerCase().includes(search.toLowerCase()) ||
      (alert.location ?? "").toLowerCase().includes(search.toLowerCase());
    if (!matchesSearch) return false;
    if (statusFilter === "All") return true;
    return alert.status === statusFilter;
  });

  const resolvedCount = alerts.filter(
    (a) => a.status === "Resolved" || a.status === "Acknowledged"
  ).length;

  return (
    <div className="dv-page">
      <div className="dv-header">
        <div>
          <span className="dv-eyebrow">Alert Notification &amp; History</span>
          <h1>Emergency Alert History</h1>
          <p>
            Review past emergency alerts, AI classification confidence, location sharing records, and
            contact notification delivery logs.
          </p>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="dv-mini-stats">
        <div className="dv-mini-stat">
          <span className="dv-mini-icon is-red">
            <History size={18} />
          </span>
          <div>
            <strong>{alerts.length}</strong>
            <small>Total Recorded Alerts</small>
          </div>
        </div>
        <div className="dv-mini-stat">
          <span className="dv-mini-icon is-green">
            <CheckCircle2 size={18} />
          </span>
          <div>
            <strong>{resolvedCount}</strong>
            <small>Resolved / Acknowledged</small>
          </div>
        </div>
        <div className="dv-mini-stat">
          <span className="dv-mini-icon is-blue">
            <ShieldAlert size={18} />
          </span>
          <div>
            <strong>{alerts.filter((a) => a.status === "Cancelled").length}</strong>
            <small>Cancelled Alerts</small>
          </div>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="dv-toolbar">
        <label className="dv-search">
          <Search size={16} />
          <input
            type="search"
            placeholder="Search by Alert ID, type, or location..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>

        <div className="dv-filter-pills" role="group" aria-label="Filter alert status">
          {(["All", "Resolved", "Acknowledged", "Cancelled"] as const).map((status) => (
            <button
              key={status}
              type="button"
              className={`dv-pill ${statusFilter === status ? "is-active" : ""}`}
              onClick={() => setStatusFilter(status)}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {/* Alert History Table */}
      <div className="dv-table-card">
        <div className="dv-table-scroll">
          <table className="dv-table">
            <thead>
              <tr>
                <th>Alert ID</th>
                <th>Date &amp; Time</th>
                <th>Category &amp; Source</th>
                <th>Location</th>
                <th>AI Confidence</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredAlerts.length === 0 ? (
                <tr>
                  <td colSpan={7} className="dv-table-empty">
                    No alerts match your current filter.
                  </td>
                </tr>
              ) : (
                filteredAlerts.map((alert) => (
                  <tr key={alert.id}>
                    <td>
                      <strong className="dv-alert-id">{alert.id}</strong>
                    </td>
                    <td>
                      <span className="dv-cell-icon">
                        <Clock size={14} /> {alert.createdAt}
                      </span>
                    </td>
                    <td>
                      <div className="dv-cell-stack">
                        <strong>{alert.alertType}</strong>
                        <small>{alert.triggerSource}</small>
                      </div>
                    </td>
                    <td>
                      <span className="dv-cell-icon">
                        <MapPin size={14} />
                        {alert.location ?? "Location not shared"}
                      </span>
                    </td>
                    <td>
                      <span
                        className={`dv-conf-pill is-${alert.aiConfidence.toLowerCase()}`}
                      >
                        <BrainCircuit size={13} />
                        {alert.aiConfidence} ({alert.confidenceScore}%)
                      </span>
                    </td>
                    <td>
                      <span className={`dv-status-pill is-${alert.status.toLowerCase()}`}>
                        {alert.status}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="dv-btn-xs"
                        onClick={() => setSelectedAlert(alert)}
                      >
                        <Eye size={14} />
                        <span>Details</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Alert Details Drawer / Modal */}
      {selectedAlert && (
        <div
          className="dash-modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="alert-detail-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedAlert(null);
          }}
        >
          <div className="dv-modal dv-modal-lg">
            <div className="dv-modal-header">
              <div>
                <span className="dv-eyebrow">Alert Audit Record</span>
                <h2 id="alert-detail-title">
                  {selectedAlert.id} &mdash; {selectedAlert.alertType}
                </h2>
              </div>
              <button
                type="button"
                className="dv-modal-close"
                aria-label="Close alert details"
                onClick={() => setSelectedAlert(null)}
              >
                <X size={18} />
              </button>
            </div>

            <div className="dv-detail-grid">
              <div className="dv-detail-item">
                <small>Timestamp</small>
                <strong>{selectedAlert.createdAt}</strong>
              </div>
              <div className="dv-detail-item">
                <small>Trigger Source</small>
                <strong>{selectedAlert.triggerSource}</strong>
              </div>
              <div className="dv-detail-item">
                <small>AI Confidence</small>
                <strong>
                  {selectedAlert.aiConfidence} ({selectedAlert.confidenceScore}%)
                </strong>
              </div>
              <div className="dv-detail-item">
                <small>Final Status</small>
                <strong>{selectedAlert.status}</strong>
              </div>
            </div>

            <div className="dv-detail-block">
              <h3>Description &amp; Location</h3>
              <p>{selectedAlert.description}</p>
              <small className="dv-detail-loc">
                <MapPin size={14} />
                {selectedAlert.location
                  ? `${selectedAlert.location} (${selectedAlert.coordinates})`
                  : "Location permission was not granted for this alert."}
              </small>
            </div>

            <div className="dv-detail-block">
              <h3>Contacts Notified ({selectedAlert.notifications.length})</h3>
              {selectedAlert.notifications.length === 0 ? (
                <p className="dv-muted-text">No external notifications were dispatched.</p>
              ) : (
                <ul className="dv-notif-list">
                  {selectedAlert.notifications.map((n, idx) => (
                    <li key={idx}>
                      <span>
                        <strong>{n.contactName}</strong> ({n.channel})
                      </span>
                      <span
                        className={`dv-delivery-pill ${
                          n.status === "Delivered" ? "is-delivered" : "is-failed"
                        }`}
                      >
                        {n.status} • {n.timestamp}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="dv-detail-block">
              <h3>Escalation &amp; Audit Timeline</h3>
              <ul className="dv-escalation-list">
                {selectedAlert.escalations.map((esc, idx) => (
                  <li key={idx}>
                    <span className="dv-esc-lvl">L{esc.level}</span>
                    <span>{esc.message}</span>
                    <time>{esc.timestamp}</time>
                  </li>
                ))}
              </ul>
            </div>

            <div className="dv-modal-actions">
              <button
                type="button"
                className="dv-btn-primary"
                onClick={() => setSelectedAlert(null)}
              >
                Close Details
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
