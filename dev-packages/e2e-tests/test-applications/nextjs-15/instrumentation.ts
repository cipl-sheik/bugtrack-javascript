import * as BugTrack from '@bugtrack/nextjs';

export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    await import('./bugtrack.server.config');
  }

  if (process.env.NEXT_RUNTIME === 'edge') {
    await import('./bugtrack.edge.config');
  }
}

export const onRequestError = BugTrack.captureRequestError;
