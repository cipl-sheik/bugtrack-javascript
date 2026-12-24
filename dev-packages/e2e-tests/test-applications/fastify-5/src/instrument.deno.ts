import * as BugTrack from '@bugtrack/deno';
import { shouldHandleError } from './shouldHandleError';

BugTrack.init({
  environment: 'qa', // dynamic sampling bias to keep transactions
  dsn: process.env.E2E_TEST_DSN,
  integrations: [BugTrack.fastifyIntegration({ shouldHandleError })],
  tracesSampleRate: 1,
  tunnel: 'http://localhost:3031/', // proxy server
  tracePropagationTargets: ['http://localhost:3030', '/external-allowed'],
});
