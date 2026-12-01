import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/prisma/db';
import { createSession, getSession } from '@/lib/session';

const UpdateSettingsSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters.'),
  username: z.string().trim().optional().default(''),
  email: z.email('Please enter a valid email address.').trim().toLowerCase(),
  phone: z.string().trim().optional().default(''),
  address: z.string().trim().optional().default(''),
  smsEnabled: z.boolean(),
  emailEnabled: z.boolean(),
  pushEnabled: z.boolean(),
  silentModeDefault: z.boolean(),
  autoShareLocation: z.boolean(),
  countdownSeconds: z.union([z.literal(0), z.literal(3), z.literal(5)]),
});

function serializeSettings(
  user: {
    fullName: string;
    username: string | null;
    email: string;
    phone: string | null;
    address: string | null;
  },
  setting: {
    smsEnabled: boolean;
    emailEnabled: boolean;
    pushEnabled: boolean;
    silentModeDefault: boolean;
    autoShareLocation: boolean;
    countdownSeconds: number;
  },
) {
  const countdown =
    setting.countdownSeconds === 0 || setting.countdownSeconds === 5
      ? setting.countdownSeconds
      : 3;

  return {
    fullName: user.fullName,
    username: user.username ?? '',
    email: user.email,
    phone: user.phone ?? '',
    address: user.address ?? '',
    smsEnabled: setting.smsEnabled,
    emailEnabled: setting.emailEnabled,
    pushEnabled: setting.pushEnabled,
    silentModeDefault: setting.silentModeDefault,
    autoShareLocation: setting.autoShareLocation,
    countdownSeconds: countdown as 0 | 3 | 5,
  };
}

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const user = await db.orm.public.User.where({ id: session.userId }).first();
    if (!user) {
      return NextResponse.json({ error: 'User not found.' }, { status: 404 });
    }

    let setting = await db.orm.public.UserSetting
      .where({ userId: session.userId })
      .first();

    if (!setting) {
      setting = await db.orm.public.UserSetting.create({ userId: session.userId });
    }

    return NextResponse.json({ settings: serializeSettings(user, setting) });
  } catch (err) {
    console.error('[api/settings] GET failed:', err);
    return NextResponse.json({ error: 'Failed to load settings.' }, { status: 500 });
  }
}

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

  const parsed = UpdateSettingsSchema.safeParse(body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message ?? 'Invalid settings data.';
    return NextResponse.json({ error: firstIssue }, { status: 400 });
  }

  const data = parsed.data;

  try {
    const currentUser = await db.orm.public.User.where({ id: session.userId }).first();
    if (!currentUser) {
      return NextResponse.json({ error: 'User not found.' }, { status: 404 });
    }

    if (data.email !== currentUser.email) {
      const emailTaken = await db.orm.public.User.where({ email: data.email }).first();
      if (emailTaken && emailTaken.id !== session.userId) {
        return NextResponse.json(
          { error: 'That email address is already in use.' },
          { status: 409 },
        );
      }
    }

    const normalizedUsername = data.username ? data.username : null;
    if (normalizedUsername && normalizedUsername !== currentUser.username) {
      const usernameTaken = await db.orm.public.User
        .where({ username: normalizedUsername })
        .first();
      if (usernameTaken && usernameTaken.id !== session.userId) {
        return NextResponse.json(
          { error: 'That username is already taken.' },
          { status: 409 },
        );
      }
    }

    const updatedUser = await db.orm.public.User
      .where({ id: session.userId })
      .update({
        fullName: data.fullName,
        username: normalizedUsername,
        email: data.email,
        phone: data.phone || null,
        address: data.address || null,
      });

    if (!updatedUser) {
      return NextResponse.json({ error: 'User not found.' }, { status: 404 });
    }

    const existingSetting = await db.orm.public.UserSetting
      .where({ userId: session.userId })
      .first();

    const updatedSetting = existingSetting
      ? await db.orm.public.UserSetting
          .where({ userId: session.userId })
          .update({
            smsEnabled: data.smsEnabled,
            emailEnabled: data.emailEnabled,
            pushEnabled: data.pushEnabled,
            silentModeDefault: data.silentModeDefault,
            autoShareLocation: data.autoShareLocation,
            countdownSeconds: data.countdownSeconds,
          })
      : await db.orm.public.UserSetting.create({
          userId: session.userId,
          smsEnabled: data.smsEnabled,
          emailEnabled: data.emailEnabled,
          pushEnabled: data.pushEnabled,
          silentModeDefault: data.silentModeDefault,
          autoShareLocation: data.autoShareLocation,
          countdownSeconds: data.countdownSeconds,
        });

    if (!updatedSetting) {
      return NextResponse.json({ error: 'Failed to update settings.' }, { status: 500 });
    }

    // Keep session cookie in sync if name or email changed
    if (updatedUser.fullName !== session.fullName || updatedUser.email !== session.email) {
      await createSession(updatedUser.id, updatedUser.fullName, updatedUser.email);
    }

    return NextResponse.json({ settings: serializeSettings(updatedUser, updatedSetting) });
  } catch (err) {
    console.error('[api/settings] PATCH failed:', err);
    return NextResponse.json({ error: 'Failed to save settings.' }, { status: 500 });
  }
}
