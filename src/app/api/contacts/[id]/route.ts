import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/prisma/db';
import { getSession } from '@/lib/session';

const UpdateContactSchema = z
  .object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters.').optional(),
    phone: z.string().trim().min(5, 'Please enter a valid phone number.').optional(),
    email: z.email('Please enter a valid email address.').trim().toLowerCase().optional(),
    relationship: z.string().trim().min(2, 'Relationship is required.').optional(),
    priority: z.enum(['Primary', 'Secondary']).optional(),
    isActive: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided to update.',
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

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await context.params;
  const contactId = Number(id);
  if (!Number.isInteger(contactId) || contactId <= 0) {
    return NextResponse.json({ error: 'Invalid contact ID.' }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const parsed = UpdateContactSchema.safeParse(body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message ?? 'Invalid contact update data.';
    return NextResponse.json({ error: firstIssue }, { status: 400 });
  }

  try {
    const existing = await db.orm.public.EmergencyContact
      .where({ id: contactId, userId: session.userId })
      .first();

    if (!existing) {
      return NextResponse.json({ error: 'Contact not found.' }, { status: 404 });
    }

    const updated = await db.orm.public.EmergencyContact
      .where({ id: contactId, userId: session.userId })
      .update(parsed.data);

    if (!updated) {
      return NextResponse.json({ error: 'Contact not found.' }, { status: 404 });
    }

    return NextResponse.json({ contact: serializeContact(updated) });
  } catch (err) {
    console.error('[api/contacts/[id]] PATCH failed:', err);
    return NextResponse.json({ error: 'Failed to update emergency contact.' }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await context.params;
  const contactId = Number(id);
  if (!Number.isInteger(contactId) || contactId <= 0) {
    return NextResponse.json({ error: 'Invalid contact ID.' }, { status: 400 });
  }

  try {
    const existing = await db.orm.public.EmergencyContact
      .where({ id: contactId, userId: session.userId })
      .first();

    if (!existing) {
      return NextResponse.json({ error: 'Contact not found.' }, { status: 404 });
    }

    await db.orm.public.EmergencyContact
      .where({ id: contactId, userId: session.userId })
      .delete();

    return NextResponse.json({ deletedId: id });
  } catch (err) {
    console.error('[api/contacts/[id]] DELETE failed:', err);
    return NextResponse.json({ error: 'Failed to delete emergency contact.' }, { status: 500 });
  }
}
