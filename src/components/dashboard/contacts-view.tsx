"use client";

import { useState } from "react";
import {
  CheckCircle2,
  Edit3,
  Mail,
  Phone,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import type { ContactPriority, EmergencyContact } from "./types";

interface ContactsViewProps {
  contacts: EmergencyContact[];
  isLoading?: boolean;
  onAddContact: (contact: Omit<EmergencyContact, "id">) => Promise<{ ok: boolean; error?: string }>;
  onUpdateContact: (contact: EmergencyContact) => Promise<{ ok: boolean; error?: string }>;
  onDeleteContact: (id: string) => Promise<{ ok: boolean; error?: string }>;
}

const emptyForm = {
  name: "",
  phone: "",
  email: "",
  relationship: "",
  priority: "Primary" as ContactPriority,
  isActive: true,
};

export default function ContactsView({
  contacts,
  isLoading = false,
  onAddContact,
  onUpdateContact,
  onDeleteContact,
}: ContactsViewProps) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"All" | "Primary" | "Active">("All");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<EmergencyContact | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const activeCount = contacts.filter((c) => c.isActive).length;
  const primaryCount = contacts.filter((c) => c.priority === "Primary").length;

  const filteredContacts = contacts.filter((c) => {
    const matchesSearch =
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.phone.toLowerCase().includes(search.toLowerCase()) ||
      c.email.toLowerCase().includes(search.toLowerCase()) ||
      c.relationship.toLowerCase().includes(search.toLowerCase());

    if (!matchesSearch) return false;
    if (filter === "Primary") return c.priority === "Primary";
    if (filter === "Active") return c.isActive;
    return true;
  });

  function openAddModal() {
    setEditingId(null);
    setForm(emptyForm);
    setFormError("");
    setModalOpen(true);
  }

  function openEditModal(contact: EmergencyContact) {
    setEditingId(contact.id);
    setForm({
      name: contact.name,
      phone: contact.phone,
      email: contact.email,
      relationship: contact.relationship,
      priority: contact.priority,
      isActive: contact.isActive,
    });
    setFormError("");
    setModalOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim() || !form.phone.trim() || !form.email.trim() || !form.relationship.trim()) {
      setFormError("Please fill in all required contact fields.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setFormError("Please enter a valid email address.");
      return;
    }

    setSaving(true);
    setFormError("");
    const result = editingId
      ? await onUpdateContact({ id: editingId, ...form })
      : await onAddContact(form);
    setSaving(false);

    if (!result.ok) {
      setFormError(result.error ?? "Could not save contact.");
      return;
    }
    setModalOpen(false);
  }

  return (
    <div className="dv-page">
      {/* Header */}
      <div className="dv-header">
        <div>
          <span className="dv-eyebrow">Emergency Contact Management</span>
          <h1>Trusted Emergency Contacts</h1>
          <p>
            Manage people who will receive instant notifications and your permitted location during an
            emergency.
          </p>
        </div>
        <button type="button" className="dv-btn-primary" onClick={openAddModal}>
          <Plus size={18} />
          <span>Add Emergency Contact</span>
        </button>
      </div>

      {/* Summary Strip */}
      <div className="dv-mini-stats">
        <div className="dv-mini-stat">
          <span className="dv-mini-icon is-red">
            <Users size={18} />
          </span>
          <div>
            <strong>{contacts.length}</strong>
            <small>Total Contacts</small>
          </div>
        </div>
        <div className="dv-mini-stat">
          <span className="dv-mini-icon is-green">
            <CheckCircle2 size={18} />
          </span>
          <div>
            <strong>{activeCount}</strong>
            <small>Active Recipients</small>
          </div>
        </div>
        <div className="dv-mini-stat">
          <span className="dv-mini-icon is-blue">
            <ShieldCheck size={18} />
          </span>
          <div>
            <strong>{primaryCount}</strong>
            <small>Primary Priority</small>
          </div>
        </div>
      </div>

      {/* Toolbar */}
      <div className="dv-toolbar">
        <label className="dv-search">
          <Search size={16} />
          <input
            type="search"
            placeholder="Search by name, phone, email, or relationship..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>

        <div className="dv-filter-pills" role="group" aria-label="Filter contacts">
          {(["All", "Primary", "Active"] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              className={`dv-pill ${filter === tab ? "is-active" : ""}`}
              onClick={() => setFilter(tab)}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Contacts List */}
      {isLoading ? (
        <div className="dv-empty">
          <Users size={36} />
          <h3>Loading emergency contacts...</h3>
          <p>Fetching your trusted contacts from the database.</p>
        </div>
      ) : filteredContacts.length === 0 ? (
        <div className="dv-empty">
          <UserPlus size={36} />
          <h3>No matching contacts found</h3>
          <p>Add a trusted family member or friend so they can be alerted in emergencies.</p>
          <button type="button" className="dv-btn-primary" onClick={openAddModal}>
            <Plus size={16} />
            <span>Add First Contact</span>
          </button>
        </div>
      ) : (
        <div className="dv-contacts-grid">
          {filteredContacts.map((contact) => (
            <article
              key={contact.id}
              className={`dv-contact-card ${!contact.isActive ? "is-inactive" : ""}`}
            >
              <div className="dv-contact-top">
                <div className="dv-contact-identity">
                  <span className="dv-contact-avatar">
                    {contact.name
                      .split(" ")
                      .map((part) => part[0])
                      .slice(0, 2)
                      .join("")
                      .toUpperCase()}
                  </span>
                  <div>
                    <h3>{contact.name}</h3>
                    <span className="dv-contact-rel">{contact.relationship}</span>
                  </div>
                </div>

                <span
                  className={`dv-badge ${
                    contact.priority === "Primary" ? "is-primary" : "is-secondary"
                  }`}
                >
                  {contact.priority}
                </span>
              </div>

              <div className="dv-contact-details">
                <div>
                  <Phone size={15} />
                  <span>{contact.phone}</span>
                </div>
                <div>
                  <Mail size={15} />
                  <span>{contact.email}</span>
                </div>
              </div>

              <div className="dv-contact-footer">
                <label className="dv-switch-label">
                  <input
                    type="checkbox"
                    checked={contact.isActive}
                    onChange={() =>
                      onUpdateContact({ ...contact, isActive: !contact.isActive })
                    }
                  />
                  <span className="dv-switch" aria-hidden="true" />
                  <span>{contact.isActive ? "Active" : "Inactive"}</span>
                </label>

                <div className="dv-contact-actions">
                  <button
                    type="button"
                    className="dv-icon-btn"
                    aria-label={`Edit ${contact.name}`}
                    onClick={() => openEditModal(contact)}
                  >
                    <Edit3 size={16} />
                  </button>
                  <button
                    type="button"
                    className="dv-icon-btn is-danger"
                    aria-label={`Delete ${contact.name}`}
                    onClick={() => setDeleteTarget(contact)}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Add / Edit Contact Modal */}
      {modalOpen && (
        <div
          className="dash-modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="contact-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setModalOpen(false);
          }}
        >
          <div className="dv-modal">
            <div className="dv-modal-header">
              <h2 id="contact-modal-title">
                {editingId ? "Edit Emergency Contact" : "Add Emergency Contact"}
              </h2>
              <button
                type="button"
                className="dv-modal-close"
                aria-label="Close modal"
                onClick={() => setModalOpen(false)}
              >
                <X size={18} />
              </button>
            </div>

            <form className="dv-form" onSubmit={handleSave}>
              {formError && <p className="dv-form-error">{formError}</p>}

              <label className="dv-field">
                <span>Full Name *</span>
                <input
                  type="text"
                  placeholder="e.g., Amina Tariq"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </label>

              <div className="dv-form-row">
                <label className="dv-field">
                  <span>Phone Number *</span>
                  <input
                    type="tel"
                    placeholder="+92 300 0000000"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  />
                </label>

                <label className="dv-field">
                  <span>Relationship *</span>
                  <input
                    type="text"
                    placeholder="e.g., Mother, Brother"
                    value={form.relationship}
                    onChange={(e) => setForm({ ...form, relationship: e.target.value })}
                  />
                </label>
              </div>

              <label className="dv-field">
                <span>Email Address *</span>
                <input
                  type="email"
                  placeholder="contact@example.com"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </label>

              <div className="dv-form-row">
                <label className="dv-field">
                  <span>Priority Level</span>
                  <select
                    value={form.priority}
                    onChange={(e) =>
                      setForm({ ...form, priority: e.target.value as ContactPriority })
                    }
                  >
                    <option value="Primary">Primary (Notified First)</option>
                    <option value="Secondary">Secondary (Escalation)</option>
                  </select>
                </label>

                <div className="dv-field">
                  <span>Recipient Status</span>
                  <label className="dv-switch-label dv-switch-box">
                    <input
                      type="checkbox"
                      checked={form.isActive}
                      onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                    />
                    <span className="dv-switch" aria-hidden="true" />
                    <span>{form.isActive ? "Active for Alerts" : "Paused"}</span>
                  </label>
                </div>
              </div>

              <div className="dv-modal-actions">
                <button
                  type="button"
                  className="dv-btn-secondary"
                  onClick={() => setModalOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="dv-btn-primary" disabled={saving}>
                  {saving ? "Saving..." : editingId ? "Save Changes" : "Add Contact"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          className="dash-modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setDeleteTarget(null);
          }}
        >
          <div className="dv-modal dv-modal-sm">
            <div className="dv-modal-header">
              <h2 id="delete-modal-title">Remove Emergency Contact</h2>
              <button
                type="button"
                className="dv-modal-close"
                aria-label="Close modal"
                onClick={() => setDeleteTarget(null)}
              >
                <X size={18} />
              </button>
            </div>
            <p className="dv-delete-copy">
              Are you sure you want to remove <strong>{deleteTarget.name}</strong> from your trusted
              emergency contacts? They will no longer receive SOS alerts.
            </p>
            <div className="dv-modal-actions">
              <button
                type="button"
                className="dv-btn-secondary"
                onClick={() => setDeleteTarget(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="dv-btn-primary"
                disabled={saving}
                onClick={async () => {
                  setSaving(true);
                  await onDeleteContact(deleteTarget.id);
                  setSaving(false);
                  setDeleteTarget(null);
                }}
              >
                {saving ? "Removing..." : "Remove Contact"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
