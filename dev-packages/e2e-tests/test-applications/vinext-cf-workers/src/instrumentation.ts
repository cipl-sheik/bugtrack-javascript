import * as BugTrack from '@bugtrack/nextjs';

export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    await import('../bugtrack.server.config');
  }
}

export const onRequestError = BugTrack.captureRequestError;
