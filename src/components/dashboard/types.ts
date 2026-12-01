export type ContactPriority = "Primary" | "Secondary";

export interface EmergencyContact {
  id: string;
  name: string;
  phone: string;
  email: string;
  relationship: string;
  priority: ContactPriority;
  isActive: boolean;
}

export type AlertStatus =
  | "Validating"
  | "Analyzing"
  | "Pending"
  | "Notifying"
  | "Escalating"
  | "Acknowledged"
  | "Resolved"
  | "Cancelled"
  | "Failed";

export type ConfidenceLevel = "High" | "Medium" | "Low";

export interface NotificationDelivery {
  contactId: string;
  contactName: string;
  channel: "SMS" | "Email" | "Push";
  status: "Pending" | "Sent" | "Delivered" | "Failed";
  timestamp: string;
}

export interface EscalationEntry {
  level: number;
  message: string;
  timestamp: string;
}

export interface AlertRecord {
  id: string;
  alertType: string;
  triggerSource: "SOS Button" | "Silent Mode";
  description: string;
  location: string | null;
  coordinates: string | null;
  aiConfidence: ConfidenceLevel;
  confidenceScore: number;
  status: AlertStatus;
  createdAt: string;
  notifications: NotificationDelivery[];
  escalations: EscalationEntry[];
}

export interface UserSettings {
  fullName: string;
  username: string;
  email: string;
  phone: string;
  address: string;
  smsEnabled: boolean;
  emailEnabled: boolean;
  pushEnabled: boolean;
  silentModeDefault: boolean;
  autoShareLocation: boolean;
  countdownSeconds: 0 | 3 | 5;
}

export const defaultUserSettings: UserSettings = {
  fullName: "",
  username: "",
  email: "",
  phone: "",
  address: "",
  smsEnabled: true,
  emailEnabled: true,
  pushEnabled: true,
  silentModeDefault: false,
  autoShareLocation: true,
  countdownSeconds: 3,
};
