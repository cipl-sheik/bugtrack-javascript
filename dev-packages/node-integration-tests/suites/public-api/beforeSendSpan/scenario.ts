import * as BugTrack from '@bugtrack/node';
import { loggingTransport } from '@bugtrack-internal/node-integration-tests';

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  tracesSampleRate: 1.0,
  transport: loggingTransport,
  release: '1.0.0',
  beforeSendSpan: span => {
    if (span.name === 'test-child-span') {
      span.name = 'customChildSpanName';
      if (!span.attributes) {
        span.attributes = {};
      }
      span.attributes['bugtrack.custom_attribute'] = 'customAttributeValue';
      // @ts-ignore - technically this is something we have to expect, despite types saying it's invalid
      span.status = 'something';
      span.links = [
        {
          trace_id: '123',
          span_id: '456',
          attributes: {
            'bugtrack.link.type': 'custom_link',
          },
        },
      ];
    }
    return span;
  },
});

BugTrack.startSpan({ name: 'test-span', op: 'test' }, () => {
  BugTrack.startSpan({ name: 'test-child-span', op: 'test-child' }, () => {
    // noop
  });
});
