import * as BugTrack from '@bugtrack/node';
import { loggingTransport } from '@bugtrack-internal/node-integration-tests';

BugTrack.init({
  traceLifecycle: 'static',
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  release: '1.0',
  tracesSampleRate: 1.0,
  transport: loggingTransport,
});

BugTrack.startSpan({ name: 'root_span' }, () => {
  BugTrack.startSpan(
    {
      name: 'span_1',
      attributes: {
        foo: 'bar',
        baz: [1, 2, 3],
      },
    },
    () => undefined,
  );

  // span_2 doesn't finish
  BugTrack.startInactiveSpan({ name: 'span_2' });

  BugTrack.startSpan({ name: 'span_3' }, () => {
    // span_4 is the child of span_3 but doesn't finish.
    BugTrack.startInactiveSpan({ name: 'span_4', attributes: { qux: 'quux' } });

    // span_5 is another child of span_3 but finishes.
    BugTrack.startSpan({ name: 'span_5' }, () => undefined);
  });
});
