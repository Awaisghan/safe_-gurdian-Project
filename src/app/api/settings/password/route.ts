import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { db } from '@/prisma/db';
import { getSession } from '@/lib/session';

const ChangePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required.'),
    newPassword: z
      .string()
      .min(8, 'New password must be at least 8 characters.')
      .regex(/[A-Z]/, 'New password must contain at least one uppercase letter.')
      .regex(/[0-9]/, 'New password must contain at least one number.'),
    confirmPassword: z.string(),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: 'New passwords do not match.',
    path: ['confirmPassword'],
  });

export async function PATCH(request: Request) {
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

  const parsed = ChangePasswordSchema.safeParse(body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message ?? 'Invalid password fields.';
    return NextResponse.json({ error: firstIssue }, { status: 400 });
  }

  const { currentPassword, newPassword } = parsed.data;

  try {
    const user = await db.orm.public.User.where({ id: session.userId }).first();
    if (!user) {
      return NextResponse.json({ error: 'User not found.' }, { status: 404 });
    }

    const match = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!match) {
      return NextResponse.json(
        { error: 'Current password is incorrect.' },
        { status: 400 },
      );
    }

    const passwordHash = await bcrypt.hash(newPassword, 12);
    await db.orm.public.User
      .where({ id: session.userId })
      .update({ passwordHash });

    await db.orm.public.AuditLog.create({
      userId: session.userId,
      action: 'PASSWORD_CHANGED',
      entityType: 'User',
      entityId: session.userId,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[api/settings/password] PATCH failed:', err);
    return NextResponse.json({ error: 'Failed to update password.' }, { status: 500 });
  }
}
