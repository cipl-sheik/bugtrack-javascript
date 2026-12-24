import { env } from '$env/dynamic/public';
import * as BugTrack from '@bugtrack/sveltekit';

BugTrack.init({
  environment: 'qa',
  dsn: env.PUBLIC_E2E_TEST_DSN,
  tunnel: `http://localhost:3031/`, // proxy server
});

export const handleError = BugTrack.handleErrorWithBugTrack();
