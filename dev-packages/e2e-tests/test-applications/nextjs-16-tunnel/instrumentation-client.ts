import * as BugTrack from '@bugtrack/nextjs';
import { BUGTRACK_DSN } from './bugtrack-dsn';

BugTrack.init({
  environment: 'qa', // dynamic sampling bias to keep transactions
  dsn: BUGTRACK_DSN,
  // The other variants use the tunnelRoute of withBugTrackConfig
  tunnel: process.env.NEXT_PUBLIC_E2E_TEST_TUNNEL_MODE === 'managed' ? true : undefined,
  tracesSampleRate: 1.0,
});

export const onRouterTransitionStart = BugTrack.captureRouterTransitionStart;
