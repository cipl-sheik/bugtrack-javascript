import { E2E_TEST_DSN } from '$env/static/private';
import { handleErrorWithBugTrack, initCloudflareBugTrackHandle, bugtrackHandle, metrics } from '@bugtrack/sveltekit';
import { sequence } from '@sveltejs/kit/hooks';

export const handleError = handleErrorWithBugTrack();

export const handle = sequence(
  initCloudflareBugTrackHandle({
    dsn: E2E_TEST_DSN,
    tunnel: 'http://localhost:3031/', // proxy server
    tracesSampleRate: 1.0,
  }),
  bugtrackHandle(),
  ({ event, resolve }) => {
    metrics.count('requests');
    return resolve(event);
  },
);
