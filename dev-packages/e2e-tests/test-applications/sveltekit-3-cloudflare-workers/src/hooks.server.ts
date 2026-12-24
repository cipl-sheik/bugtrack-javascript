import { E2E_TEST_DSN } from '$app/env/private';
import { handleErrorWithBugTrack, initCloudflareBugTrackHandle, bugtrackHandle } from '@bugtrack/sveltekit';
import { sequence } from '@sveltejs/kit/hooks';

// not logging anything to console to avoid noise in the test output
export const handleError = handleErrorWithBugTrack(() => {});

export const handle = sequence(
  initCloudflareBugTrackHandle({
    environment: 'qa', // dynamic sampling bias to keep spans
    dsn: E2E_TEST_DSN,
    debug: !!process.env.DEBUG,
    tunnel: 'http://localhost:3031/', // proxy server
    tracesSampleRate: 1.0,
  }),
  bugtrackHandle(),
);
