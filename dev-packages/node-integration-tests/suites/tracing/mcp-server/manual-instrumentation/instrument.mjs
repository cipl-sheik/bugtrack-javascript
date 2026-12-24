import * as BugTrack from '@bugtrack/node';
import { loggingTransport } from '@bugtrack-internal/node-integration-tests';

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  release: '1.0',
  tracesSampleRate: 1.0,
  transport: loggingTransport,
  enableOpenTelemetrySetup: process.env.ENABLE_OTEL === 'true',
});

let initializeSpansStarted = 0;
BugTrack.getClient()?.on('spanStart', span => {
  const attributes = BugTrack.spanToJSON(span).attributes;
  if (attributes['bugtrack.op'] === 'mcp.server' && attributes['mcp.method.name'] === 'initialize') {
    initializeSpansStarted += 1;
    span.setAttribute('test.mcp.initialize_spans_started', initializeSpansStarted);
  }
});
