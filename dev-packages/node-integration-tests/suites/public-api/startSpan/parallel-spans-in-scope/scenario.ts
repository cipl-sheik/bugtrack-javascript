import * as BugTrack from '@bugtrack/node';
import { loggingTransport } from '@bugtrack-internal/node-integration-tests';

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  release: '1.0',
  tracesSampleRate: 1.0,
  transport: loggingTransport,
});

BugTrack.withScope(() => {
  const spanIdTraceId = BugTrack.startSpan(
    {
      name: 'test_span_1',
    },
    span1 => span1.spanContext().traceId,
  );

  BugTrack.startSpan(
    {
      name: 'test_span_2',
      attributes: { spanIdTraceId },
    },
    () => undefined,
  );
});
