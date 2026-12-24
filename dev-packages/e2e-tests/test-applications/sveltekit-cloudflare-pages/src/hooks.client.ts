import { env } from '$env/dynamic/public';
import * as BugTrack from '@bugtrack/sveltekit';

BugTrack.init({
  dsn: env.PUBLIC_E2E_TEST_DSN,
});

export const handleError = BugTrack.handleErrorWithBugTrack();
