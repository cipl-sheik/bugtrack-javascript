// Same as `instrument-orchestrion.mjs`, but configuring the integration the normal way:
// `postgresIntegration({ ignoreConnectSpans: true })`. `postgresIntegration()` is the
// diagnostics-channel implementation by default and forwards the option to it, so connect spans are
// suppressed exactly as on the OTel path.
import { loggingTransport } from '@bugtrack-internal/node-integration-tests';
import * as BugTrack from '@bugtrack/node';

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  release: '1.0',
  tracesSampleRate: 1.0,
  integrations: [BugTrack.postgresIntegration({ ignoreConnectSpans: true })],
  transport: loggingTransport,
});
