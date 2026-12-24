import * as BugTrack from '@bugtrack/nextjs';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  BugTrack.captureException(new Error('route-handler-capture-exception'));
  return NextResponse.json({ message: 'Exception captured' });
}
