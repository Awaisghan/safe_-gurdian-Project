import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/prisma/db';
import { getSession } from '@/lib/session';

const CreateContactSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters.'),
  phone: z.string().trim().min(5, 'Please enter a valid phone number.'),
  email: z.email('Please enter a valid email address.').trim().toLowerCase(),
  relationship: z.string().trim().min(2, 'Relationship is required.'),
  priority: z.enum(['Primary', 'Secondary']).default('Primary'),
  isActive: z.boolean().default(true),
});

function serializeContact(c: {
  id: number;
  name: string;
  phone: string;
  email: string;
  relationship: string;
  priority: 'Primary' | 'Secondary';
  isActive: boolean;
}) {
  return {
    id: String(c.id),
    name: c.name,
    phone: c.phone,
    email: c.email,
    relationship: c.relationship,
    priority: c.priority,
    isActive: c.isActive,
  };
}

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const rows = await db.orm.public.EmergencyContact
      .where({ userId: session.userId })
      .orderBy((c) => c.createdAt.desc())
      .all();

    return NextResponse.json({
      contacts: rows.map(serializeContact),
    });
  } catch (err) {
    console.error('[api/contacts] GET failed:', err);
    return NextResponse.json({ error: 'Failed to load emergency contacts.' }, { status: 500 });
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

  const parsed = CreateContactSchema.safeParse(body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message ?? 'Invalid contact details.';
    return NextResponse.json({ error: firstIssue }, { status: 400 });
  }

  try {
    const created = await db.orm.public.EmergencyContact.create({
      userId: session.userId,
      name: parsed.data.name,
      phone: parsed.data.phone,
      email: parsed.data.email,
      relationship: parsed.data.relationship,
      priority: parsed.data.priority,
      isActive: parsed.data.isActive,
    });

    return NextResponse.json(
      { contact: serializeContact(created) },
      { status: 201 },
    );
  } catch (err) {
    console.error('[api/contacts] POST failed:', err);
    return NextResponse.json({ error: 'Failed to create emergency contact.' }, { status: 500 });
  }
}
