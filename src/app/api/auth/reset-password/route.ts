import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { db } from '@/prisma/db';

const ResetSchema = z
  .object({
    email: z.email('Please enter a valid email address.').trim().toLowerCase(),
    otp: z
      .string()
      .trim()
      .regex(/^\d{6}$/, 'OTP must be a 6-digit code.'),
    newPassword: z
      .string()
      .min(6, 'Password must be at least 6 characters.')
      .max(100, 'Password is too long.'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  });

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const parsed = ResetSchema.safeParse(body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message ?? 'Invalid reset payload.';
    return NextResponse.json({ error: firstIssue }, { status: 400 });
  }

  const { email, otp, newPassword } = parsed.data;

  try {
    const user = await db.orm.public.User.where({ email }).first();
    if (!user) {
      return NextResponse.json({ error: 'Invalid or expired OTP.' }, { status: 400 });
    }

    const otpRecords = await db.orm.public.PasswordResetOtp
      .where({ userId: user.id, used: false })
      .orderBy((o) => o.createdAt.desc())
      .all();

    const latestOtp = otpRecords[0];
    if (!latestOtp || latestOtp.expiresAt <= new Date()) {
      return NextResponse.json(
        { error: 'OTP has expired or is invalid. Please request a new one.' },
        { status: 400 },
      );
    }

    const isMatch = await bcrypt.compare(otp, latestOtp.otpHash);
    if (!isMatch) {
      return NextResponse.json({ error: 'Invalid OTP code. Please check and try again.' }, { status: 400 });
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);

    await db.orm.public.PasswordResetOtp
      .where({ id: latestOtp.id })
      .update({ used: true });

    await db.orm.public.User
      .where({ id: user.id })
      .update({ passwordHash });

    await db.orm.public.AuditLog.create({
      userId: user.id,
      action: 'PASSWORD_RESET_COMPLETED',
      entityType: 'User',
      entityId: user.id,
      details: 'Password reset via email OTP',
    });

    return NextResponse.json({
      ok: true,
      message: 'Password reset successfully! You can now log in with your new password.',
    });
  } catch (err) {
    console.error('[api/auth/reset-password] failed:', err);
    return NextResponse.json({ error: 'Failed to reset password.' }, { status: 500 });
  }
}
