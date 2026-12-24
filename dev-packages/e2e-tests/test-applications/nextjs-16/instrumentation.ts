import * as BugTrack from '@bugtrack/nextjs';
// Regression guard for https://github.com/bugtrack/bugtrack-javascript/issues/21317:
import { pinoIntegration } from '@bugtrack/nextjs';

void pinoIntegration;

export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    await import('./bugtrack.server.config');
  }

  if (process.env.NEXT_RUNTIME === 'edge') {
    await import('./bugtrack.edge.config');
  }
}

export const onRequestError = BugTrack.captureRequestError;
