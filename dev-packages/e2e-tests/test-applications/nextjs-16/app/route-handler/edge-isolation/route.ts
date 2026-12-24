import * as BugTrack from '@bugtrack/nextjs';
import { NextResponse } from 'next/server';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const requestId = request.headers.get('x-request-id') ?? 'unknown';

  BugTrack.setUser({ id: requestId });
  BugTrack.setTag('request-id', requestId);

  // Keep the concurrent requests of the test overlapping.
  await new Promise(resolve => setTimeout(resolve, 100));

  BugTrack.captureMessage(`edge-isolation ${requestId}`);

  return NextResponse.json({ requestId });
}
