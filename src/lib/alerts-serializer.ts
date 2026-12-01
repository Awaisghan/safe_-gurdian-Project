import type {
  AlertRecord,
  AlertStatus,
  ConfidenceLevel,
  EscalationEntry,
  NotificationDelivery,
} from '@/components/dashboard/types';

export interface DbNotificationRow {
  id: number;
  contactId: number;
  channel: 'Email' | 'SMS' | 'Push';
  status: 'Pending' | 'Sent' | 'Delivered' | 'Failed';
  sentAt: Date | null;
  deliveredAt: Date | null;
  createdAt: Date;
  contact?: {
    id: number;
    name: string;
  } | null;
}

export interface DbEscalationRow {
  id: number;
  level: number;
  message: string;
  triggeredAt: Date;
}

export interface DbAlertRow {
  id: number;
  alertCode: string;
  alertType: string;
  triggerSource: 'SOSButton' | 'SilentMode';
  description: string | null;
  latitude: number | null;
  longitude: number | null;
  locationLabel: string | null;
  status: AlertStatus;
  aiConfidence: ConfidenceLevel | null;
  confidenceScore: number | null;
  createdAt: Date;
  notifications?: DbNotificationRow[];
  escalations?: DbEscalationRow[];
}

function formatTime(d: Date): string {
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function formatCreatedAt(d: Date): string {
  const datePart = d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  return `${datePart} • ${formatTime(d)}`;
}

export function serializeAlert(alert: DbAlertRow): AlertRecord {
  const hasCoords =
    typeof alert.latitude === 'number' && typeof alert.longitude === 'number';

  const notifications: NotificationDelivery[] = (alert.notifications ?? []).map((n) => ({
    contactId: String(n.contactId),
    contactName: n.contact?.name ?? `Contact #${n.contactId}`,
    channel: n.channel,
    status: n.status,
    timestamp: formatTime(n.deliveredAt ?? n.sentAt ?? n.createdAt),
  }));

  const escalations: EscalationEntry[] = (alert.escalations ?? []).map((e) => ({
    level: e.level,
    message: e.message,
    timestamp: formatTime(e.triggeredAt),
  }));

  return {
    id: alert.alertCode,
    alertType: alert.alertType,
    triggerSource: alert.triggerSource === 'SilentMode' ? 'Silent Mode' : 'SOS Button',
    description: alert.description ?? '',
    location: alert.locationLabel ?? (hasCoords ? 'Live GPS Location' : null),
    coordinates: hasCoords
      ? `${alert.latitude!.toFixed(4)}° N, ${alert.longitude!.toFixed(4)}° E`
      : null,
    aiConfidence: alert.aiConfidence ?? 'High',
    confidenceScore: alert.confidenceScore ?? 90,
    status: alert.status,
    createdAt: formatCreatedAt(alert.createdAt),
    notifications,
    escalations,
  };
}
