import * as BugTrack from '@bugtrack/node';
import { loggingTransport } from '@bugtrack-internal/node-integration-tests';

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  tracesSampleRate: 1.0,
  transport: loggingTransport,
  // This suite drives the raw OpenTelemetry tracer (`client.tracer.startActiveSpan`), which only
  // produces spans when BugTrack owns the tracer provider.
  enableOpenTelemetrySetup: true,
});
