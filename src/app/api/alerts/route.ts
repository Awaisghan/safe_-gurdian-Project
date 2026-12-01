import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/prisma/db';
import { getSession } from '@/lib/session';
import { sendSosEmail } from '@/lib/email';
import { serializeAlert } from '@/lib/alerts-serializer';
import { classifyEmergency } from '@/lib/ai-classifier';

const CreateAlertSchema = z.object({
  alertType: z.string().trim().min(1, 'Alert type is required.'),
  triggerSource: z.enum(['SOS Button', 'Silent Mode']).default('SOS Button'),
  description: z.string().trim().optional().default(''),
  latitude: z.number().nullable().optional(),
  longitude: z.number().nullable().optional(),
  locationLabel: z.string().trim().nullable().optional(),
  // AI classification fields — now computed server-side, but kept optional
  // so the API stays backward-compatible.
  aiConfidence: z.enum(['High', 'Medium', 'Low']).optional(),
  confidenceScore: z.number().int().min(0).max(100).optional(),
});

async function loadFullAlert(alertId: number) {
  const alert = await db.orm.public.Alert
    .where({ id: alertId })
    .first();
  if (!alert) return null;

  const notifications = await db.orm.public.Notification
    .where({ alertId })
    .include('contact')
    .all();

  const escalations = await db.orm.public.Escalation
    .where({ alertId })
    .orderBy((e) => e.level.asc())
    .all();

  return serializeAlert({ ...alert, notifications, escalations });
}

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const alerts = await db.orm.public.Alert
      .where({ userId: session.userId })
      .orderBy((a) => a.createdAt.desc())
      .all();

    const fullAlerts = await Promise.all(
      alerts.map(async (alert) => {
        const notifications = await db.orm.public.Notification
          .where({ alertId: alert.id })
          .include('contact')
          .all();

        const escalations = await db.orm.public.Escalation
          .where({ alertId: alert.id })
          .orderBy((e) => e.level.asc())
          .all();

        return serializeAlert({ ...alert, notifications, escalations });
      }),
    );

    return NextResponse.json({ alerts: fullAlerts });
  } catch (err) {
    console.error('[api/alerts] GET failed:', err);
    return NextResponse.json({ error: 'Failed to load alert history.' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const parsed = CreateAlertSchema.safeParse(body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message ?? 'Invalid alert payload.';
    return NextResponse.json({ error: firstIssue }, { status: 400 });
  }

  const data = parsed.data;

  try {
    const activeContacts = await db.orm.public.EmergencyContact
      .where({ userId: session.userId, isActive: true })
      .all();

    if (activeContacts.length === 0) {
      return NextResponse.json(
        { error: 'No active emergency contacts configured. Please add or activate a contact first.' },
        { status: 400 },
      );
    }

    // ── Phase 6: AI Classification ──────────────────────────────────────
    // Run AI classification server-side (Gemini API → local fallback).
    // Frontend no longer sends aiConfidence / confidenceScore.
    const description =
      data.description ||
      (data.triggerSource === 'Silent Mode'
        ? 'Discreet silent emergency triggered.'
        : 'Immediate SOS button triggered.');

    const classification = await classifyEmergency(
      data.alertType,
      data.triggerSource,
      description,
    );
    const aiConfidence = data.aiConfidence ?? classification.confidence;
    const confidenceScore = data.confidenceScore ?? classification.confidenceScore;
    const aiReasoning = classification.reasoning;
    const aiEngine = classification.engine;
    // ────────────────────────────────────────────────────────────────────

    const alertCode = `ALT-${Math.floor(1000 + Math.random() * 9000)}-${Date.now().toString().slice(-3)}`;
    const triggerSourceEnum = data.triggerSource === 'Silent Mode' ? 'SilentMode' : 'SOSButton';

    const initialStatus =
      aiConfidence === 'Low'
        ? 'Cancelled'
        : aiConfidence === 'Medium'
          ? 'Pending'
          : 'Notifying';

    const createdAlert = await db.orm.public.Alert.create({
      alertCode,
      userId: session.userId,
      alertType: data.alertType,
      triggerSource: triggerSourceEnum,
      description,
      latitude: data.latitude ?? null,
      longitude: data.longitude ?? null,
      locationLabel: data.locationLabel ?? null,
      status: initialStatus,
      aiConfidence,
      confidenceScore,
    });

    // Record initial escalation / timeline entry with AI reasoning
    const engineLabel = aiEngine === 'gemini' ? '🧠 Gemini AI' : '🔧 Local Classifier';
    const initialMsg =
      initialStatus === 'Cancelled'
        ? `${engineLabel}: Confidence Low (${confidenceScore}%) — logged for monitoring only per SRS Decision Table. Reason: ${aiReasoning}`
        : initialStatus === 'Pending'
          ? `${engineLabel}: Medium Confidence (${confidenceScore}%) — awaiting user confirmation before dispatching. Reason: ${aiReasoning}`
          : `${engineLabel}: High Confidence (${confidenceScore}%) confirmed. Dispatching email alerts to ${activeContacts.length} active contact(s). Reason: ${aiReasoning}`;

    await db.orm.public.Escalation.create({
      alertId: createdAlert.id,
      level: 1,
      message: initialMsg,
    });

    // If High Confidence -> immediately send email notifications to active contacts
    if (initialStatus === 'Notifying') {
      await Promise.all(
        activeContacts.map(async (contact) => {
          const emailRes = await sendSosEmail({
            to: contact.email,
            contactName: contact.name,
            senderName: session.fullName,
            senderEmail: session.email,
            alertCode: createdAlert.alertCode,
            alertType: data.alertType,
            triggerSource: data.triggerSource,
            description,
            latitude: data.latitude ?? null,
            longitude: data.longitude ?? null,
            locationLabel: data.locationLabel ?? null,
          });

          const now = new Date();
          await db.orm.public.Notification.create({
            alertId: createdAlert.id,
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

    await db.orm.public.AuditLog.create({
      userId: session.userId,
      action: 'ALERT_CREATED',
      entityType: 'Alert',
      entityId: createdAlert.id,
      details: `${createdAlert.alertCode} (${initialStatus})`,
    });

    const full = await loadFullAlert(createdAlert.id);
    return NextResponse.json({ alert: full }, { status: 201 });
  } catch (err) {
    console.error('[api/alerts] POST failed:', err);
    return NextResponse.json({ error: 'Failed to create SOS alert.' }, { status: 500 });
  }
}
