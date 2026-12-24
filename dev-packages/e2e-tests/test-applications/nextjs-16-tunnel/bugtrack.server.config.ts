import * as BugTrack from '@bugtrack/nextjs';
import { BUGTRACK_DSN } from './bugtrack-dsn';

BugTrack.init({
  environment: 'qa', // dynamic sampling bias to keep transactions
  dsn: BUGTRACK_DSN,
  // Serves the managed tunnel of the managed variants
  integrations: process.env.NEXT_PUBLIC_E2E_TEST_TUNNEL_MODE === 'managed' ? [BugTrack.serveTunnelIntegration()] : [],
  tracesSampleRate: 1.0,
});
