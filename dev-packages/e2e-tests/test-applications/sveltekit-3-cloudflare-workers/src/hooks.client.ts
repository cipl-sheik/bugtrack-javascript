import { PUBLIC_E2E_TEST_DSN } from '$app/env/public';
import * as BugTrack from '@bugtrack/sveltekit';

BugTrack.init({
  environment: 'qa',
  dsn: PUBLIC_E2E_TEST_DSN,
  tunnel: 'http://localhost:3031/', // proxy server
  tracesSampleRate: 1.0,
});

export const handleError = BugTrack.handleErrorWithBugTrack();
