import { BUGTRACK_SEGMENT_NAME_SOURCE } from '@bugtrack/conventions/attributes';
import * as BugTrack from '@bugtrack/node';
import { loggingTransport } from '@bugtrack-internal/node-integration-tests';

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  release: '1.0',
  tracesSampleRate: 1.0,
  transport: loggingTransport,
});

BugTrack.startSpan({ name: 'test_span', attributes: { [BUGTRACK_SEGMENT_NAME_SOURCE]: 'url' } }, (span: BugTrack.Span) => {
  BugTrack.updateSpanName(span, 'new name');
});
