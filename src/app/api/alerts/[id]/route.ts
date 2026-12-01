import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/prisma/db';
import { getSession } from '@/lib/session';
import { sendSosEmail } from '@/lib/email';
import { serializeAlert } from '@/lib/alerts-serializer';

const PatchAlertSchema = z.object({
  action: z.enum(['confirm', 'escalate', 'acknowledge', 'resolve', 'cancel']),
});

const ACTION_STATUS_MAP = {
  confirm: 'Notifying',
  escalate: 'Escalating',
  acknowledge: 'Acknowledged',
  resolve: 'Resolved',
  cancel: 'Cancelled',
} as const;

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await context.params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const parsed = PatchAlertSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid alert action.' }, { status: 400 });
  }

  const { action } = parsed.data;

  try {
    const existing = await db.orm.public.Alert
      .where({ alertCode: id, userId: session.userId })
      .first();

    if (!existing) {
      return NextResponse.json({ error: 'Alert not found.' }, { status: 404 });
    }

    const nextStatus = ACTION_STATUS_MAP[action];
    const updated = await db.orm.public.Alert
      .where({ id: existing.id, userId: session.userId })
      .update({ status: nextStatus });

    if (!updated) {
      return NextResponse.json({ error: 'Alert not found.' }, { status: 404 });
    }

    const existingEscalations = await db.orm.public.Escalation
      .where({ alertId: existing.id })
      .orderBy((e) => e.level.asc())
      .all();

    const nextLevel = existingEscalations.length + 1;
    const triggerSourceLabel =
      existing.triggerSource === 'SilentMode' ? 'Silent Mode' : 'SOS Button';

    // Dispatch emails on 'confirm' (to active contacts) or 'escalate' (to secondary / active contacts)
    if (action === 'confirm' || action === 'escalate') {
      const contacts = await db.orm.public.EmergencyContact
        .where({ userId: session.userId, isActive: true })
        .all();

      const targets =
        action === 'escalate'
          ? contacts.filter((c) => c.priority === 'Secondary')
          : contacts;

      const finalTargets = targets.length > 0 ? targets : contacts;

      await Promise.all(
        finalTargets.map(async (contact) => {
          const emailRes = await sendSosEmail({
            to: contact.email,
            contactName: contact.name,
            senderName: session.fullName,
            senderEmail: session.email,
            alertCode: existing.alertCode,
            alertType: existing.alertType,
            triggerSource: triggerSourceLabel,
            description:
              action === 'escalate'
                ? `[ESCALATED] ${existing.description ?? 'No response from primary contacts.'}`
                : existing.description ?? 'Emergency confirmed by user.',
            latitude: existing.latitude,
            longitude: existing.longitude,
            locationLabel: existing.locationLabel,
          });

          const now = new Date();
          await db.orm.public.Notification.create({
            alertId: existing.id,
            contactId: contact.id,
            channel: 'Email',
            status: emailRes.sent ? 'Delivered' : emailRes.configured ? 'Failed' : 'Pending',
            errorMessage: emailRes.error ?? null,
            sentAt: emailRes.sent ? now : null,
            deliveredAt: emailRes.sent ? now : null,
          });
        }),
      );
    }

    const escalationMessages: Record<typeof action, string> = {
      confirm: 'User confirmed emergency. Dispatching email alerts to active contacts.',
      escalate: 'Primary contact did not respond — escalated to Secondary contact(s).',
      acknowledge: 'Alert marked as Acknowledged.',
      resolve: 'Alert marked as Resolved.',
      cancel: 'Alert marked as Cancelled.',
    };

    await db.orm.public.Escalation.create({
      alertId: existing.id,
      level: nextLevel,
      message: escalationMessages[action],
    });

    await db.orm.public.AuditLog.create({
      userId: session.userId,
      action: `ALERT_${action.toUpperCase()}`,
      entityType: 'Alert',
      entityId: existing.id,
      details: `${existing.alertCode} -> ${nextStatus}`,
    });

    const notifications = await db.orm.public.Notification
      .where({ alertId: existing.id })
      .include('contact')
      .all();

    const escalations = await db.orm.public.Escalation
      .where({ alertId: existing.id })
      .orderBy((e) => e.level.asc())
      .all();

    return NextResponse.json({
      alert: serializeAlert({ ...updated, notifications, escalations }),
    });
  } catch (err) {
    console.error('[api/alerts/[id]] PATCH failed:', err);
    return NextResponse.json({ error: 'Failed to update alert status.' }, { status: 500 });
  }
}
