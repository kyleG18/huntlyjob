import { NextResponse } from 'next/server';
import { runCronCycle } from '@/lib/cron';
import { timingSafeCompare, safeErrorResponse } from '@/lib/security';

export async function POST(request: Request) {
  try {
    const cronSecret = process.env.CRON_SECRET || '';
    const authHeader = request.headers.get('authorization') || '';
    const expectedHeader = `Bearer ${cronSecret}`;

    if (!cronSecret || !timingSafeCompare(authHeader, expectedHeader)) {
      return NextResponse.json({ error: 'Unauthorized cron dispatch' }, { status: 401 });
    }

    const result = await runCronCycle();
    return NextResponse.json({ success: true, result });
  } catch (error) {
    return safeErrorResponse(error, 'api/cron/trigger');
  }
}

export async function GET() {
  return NextResponse.json({
    status: 'Cron runner endpoint ready. Send authorized POST to trigger cycle.',
  });
}
