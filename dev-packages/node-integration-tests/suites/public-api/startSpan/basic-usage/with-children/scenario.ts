import * as BugTrack from '@bugtrack/node';
import { loggingTransport } from '@bugtrack-internal/node-integration-tests';

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  tracesSampleRate: 1.0,
  transport: loggingTransport,
  release: '1.0.0',
});

BugTrack.startSpan({ name: 'test-span', op: 'test' }, segmentSpan => {
  BugTrack.startSpan({ name: 'test-child-span', op: 'test-child' }, () => {
    // noop
  });

  const inactiveSpan = BugTrack.startInactiveSpan({
    name: 'test-inactive-span',
    links: [{ context: segmentSpan.spanContext(), attributes: { 'bugtrack.link.type': 'some_relation' } }],
  });
  inactiveSpan.end();

  BugTrack.startSpanManual({ name: 'test-manual-span' }, span => {
    span.end();
  });
});
