import * as BugTrack from '@bugtrack/node';
import { loggingTransport } from '@bugtrack-internal/node-integration-tests';

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  tracesSampleRate: 1.0,
  transport: loggingTransport,
  release: '1.0.0',
  traceLifecycle: 'static',
  beforeSendSpan: BugTrack.withStaticSpan(span => {
    if (span.description === 'test-child-span') {
      span.description = 'customChildSpanName';
      span.data['bugtrack.custom_attribute'] = 'customAttributeValue';
    }

    if (span.is_segment) {
      span.description = 'customRootSpanName';
      span.data['bugtrack.custom_root_attribute'] = 'customRootAttributeValue';
    }

    return span;
  }),
});

BugTrack.startSpan({ name: 'test-span', op: 'test' }, () => {
  BugTrack.startSpan({ name: 'test-child-span', op: 'test-child' }, () => {
    // noop
  });
});
