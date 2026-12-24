import * as BugTrack from '@bugtrack/nextjs';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  BugTrack.captureMessage('route-handler-message');
  return NextResponse.json({ message: 'Message captured' });
}
