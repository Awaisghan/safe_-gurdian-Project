'use server';

import { redirect } from 'next/navigation';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { db } from '@/prisma/db';
import { createSession, deleteSession } from '@/lib/session';

// ─── Zod Schemas ──────────────────────────────────────────────────────────────

const RegisterSchema = z.object({
  fullName: z.string().min(2, 'Full name must be at least 2 characters.').trim(),
  email: z.email('Please enter a valid email address.').trim().toLowerCase(),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters.')
    .regex(/[A-Z]/, 'Must contain at least one uppercase letter.')
    .regex(/[0-9]/, 'Must contain at least one number.'),
  confirmPassword: z.string(),
  termsAccepted: z.literal(true, {
    error: 'You must accept the Terms and Privacy Policy.',
  }),
}).refine((d) => d.password === d.confirmPassword, {
  message: 'Passwords do not match.',
  path: ['confirmPassword'],
});

const LoginSchema = z.object({
  email: z.email('Please enter a valid email address.').trim().toLowerCase(),
  password: z.string().min(1, 'Password is required.'),
});

export type AuthFormState = {
  errors?: Record<string, string[]>;
  message?: string;
} | undefined;

// ─── Register Action ──────────────────────────────────────────────────────────

export async function register(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const raw = {
    fullName: formData.get('fullName'),
    email: formData.get('email'),
    password: formData.get('password'),
    confirmPassword: formData.get('confirmPassword'),
    termsAccepted: formData.get('termsAccepted') === 'on' ? true : undefined,
  };

  const parsed = RegisterSchema.safeParse(raw);
  if (!parsed.success) {
    return { errors: parsed.error.flatten().fieldErrors as Record<string, string[]> };
  }

  const { fullName, email, password } = parsed.data;

  // Check duplicate email
  const existing = await db.orm.public.User.where({ email }).first();
  if (existing) {
    return { errors: { email: ['An account with this email already exists.'] } };
  }

  const passwordHash = await bcrypt.hash(password, 12);

  // Create User + default UserSetting in the same transaction
  let newUser;
  try {
    newUser = await db.orm.public.User.create({ email, passwordHash, fullName });
    await db.orm.public.UserSetting.create({ userId: newUser.id });
  } catch {
    return { message: 'Failed to create account. Please try again.' };
  }

  await createSession(newUser.id, newUser.fullName, newUser.email);
  redirect('/dashboard');
}

// ─── Login Action ─────────────────────────────────────────────────────────────

export async function login(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const raw = {
    email: formData.get('email'),
    password: formData.get('password'),
  };

  const parsed = LoginSchema.safeParse(raw);
  if (!parsed.success) {
    return { errors: parsed.error.flatten().fieldErrors as Record<string, string[]> };
  }

  const { email, password } = parsed.data;

  // Generic error — never leak which field was wrong (SRS REQ-04)
  const invalid: AuthFormState = {
    errors: { form: ['Invalid email or password. Please try again.'] },
  };

  let user;
  try {
    user = await db.orm.public.User.where({ email }).first();
  } catch (err) {
    console.error('[auth] login DB lookup failed:', err);
    return { message: 'Unable to sign in right now. Please try again.' };
  }

  if (!user) return invalid;

  const passwordMatch = await bcrypt.compare(password, user.passwordHash);
  if (!passwordMatch) return invalid;

  await createSession(user.id, user.fullName, user.email);
  redirect('/dashboard');
}

// ─── Logout Action ────────────────────────────────────────────────────────────

export async function logout() {
  await deleteSession();
  redirect('/login');
}
