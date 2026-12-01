import { NextResponse } from 'next/server';
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { db } from '@/prisma/db';
import { sendPasswordResetOtpEmail } from '@/lib/email';

const ForgotSchema = z.object({
  email: z.email('Please enter a valid email address.').trim().toLowerCase(),
});

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const parsed = ForgotSchema.safeParse(body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message ?? 'Invalid email.';
    return NextResponse.json({ error: firstIssue }, { status: 400 });
  }

  const { email } = parsed.data;

  try {
    const user = await db.orm.public.User.where({ email }).first();

    // Always return a generic success message if user doesn't exist
    // so we don't reveal which emails are registered.
    if (!user) {
      return NextResponse.json({
        ok: true,
        message: 'If an account exists with this email, a 6-digit OTP has been sent.',
      });
    }

    // Mark any previous unused OTPs for this user as used
    await db.orm.public.PasswordResetOtp
      .where({ userId: user.id, used: false })
      .update({ used: true });

    const otp = crypto.randomInt(100000, 1000000).toString();
    const otpHash = await bcrypt.hash(otp, 10);
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    await db.orm.public.PasswordResetOtp.create({
      userId: user.id,
      otpHash,
      expiresAt,
      used: false,
    });

    const emailRes = await sendPasswordResetOtpEmail({
      to: user.email,
      fullName: user.fullName,
      otp,
    });

    if (!emailRes.sent) {
      return NextResponse.json(
        { error: emailRes.error ?? 'Failed to send OTP email. Check Gmail settings in .env.' },
        { status: 500 },
      );
    }

    await db.orm.public.AuditLog.create({
      userId: user.id,
      action: 'PASSWORD_RESET_OTP_SENT',
      entityType: 'User',
      entityId: user.id,
      details: `OTP sent to ${user.email}`,
    });

    return NextResponse.json({
      ok: true,
      message: 'A 6-digit OTP has been sent to your email address.',
    });
  } catch (err) {
    console.error('[api/auth/forgot-password] failed:', err);
    return NextResponse.json({ error: 'Failed to process password reset request.' }, { status: 500 });
  }
}
