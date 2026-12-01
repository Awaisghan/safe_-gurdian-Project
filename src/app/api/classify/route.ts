import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getSession } from '@/lib/session';
import { classifyEmergency } from '@/lib/ai-classifier';

const ClassifySchema = z.object({
  alertType: z.string().trim().min(1, 'Alert type is required.'),
  triggerSource: z.enum(['SOS Button', 'Silent Mode']).default('SOS Button'),
  description: z.string().trim().optional().default(''),
});

/**
 * POST /api/classify
 * Runs AI classification on an alert description BEFORE creating the alert.
 * Returns the confidence level, score, reasoning, and which engine was used.
 */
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

  const parsed = ClassifySchema.safeParse(body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message ?? 'Invalid payload.';
    return NextResponse.json({ error: firstIssue }, { status: 400 });
  }

  const { alertType, triggerSource, description } = parsed.data;

  try {
    const result = await classifyEmergency(alertType, triggerSource, description);
    return NextResponse.json({ classification: result });
  } catch (err) {
    console.error('[api/classify] classification failed:', err);
    return NextResponse.json({ error: 'AI classification failed.' }, { status: 500 });
  }
}
