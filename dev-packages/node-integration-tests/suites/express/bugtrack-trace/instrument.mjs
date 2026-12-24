import * as BugTrack from '@bugtrack/node';
import { loggingTransport } from '@bugtrack-internal/node-integration-tests';

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  release: '1.0',
  environment: 'prod',
  // Disable attaching headers to /express endpoints so that only the outgoing
  // request to `somewhere.not.bugtrack` gets trace propagation.
  tracePropagationTargets: [/^(?!.*express).*$/],
  tracesSampleRate: 1.0,
  traceLifecycle: process.env.TRACE_LIFECYCLE === 'static' ? 'static' : 'stream',
  transport: loggingTransport,
});
