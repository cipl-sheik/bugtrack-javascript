import { BUGTRACK_LINK_TYPE } from '@bugtrack/conventions/attributes';
import * as BugTrack from '@bugtrack/node';
import { loggingTransport } from '@bugtrack-internal/node-integration-tests';

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  release: '1.0',
  tracesSampleRate: 1.0,
  transport: loggingTransport,
});

// eslint-disable-next-line @typescript-eslint/no-floating-promises
BugTrack.startSpan({ name: 'parent1' }, async parentSpan1 => {
  // eslint-disable-next-line @typescript-eslint/no-floating-promises
  BugTrack.startSpan({ name: 'child1.1' }, async childSpan1 => {
    childSpan1.addLink({
      context: parentSpan1.spanContext(),
      attributes: { [BUGTRACK_LINK_TYPE]: 'previous_trace' },
    });

    childSpan1.end();
  });

  // eslint-disable-next-line @typescript-eslint/no-floating-promises
  BugTrack.startSpan({ name: 'child1.2' }, async childSpan2 => {
    childSpan2.addLink({
      context: parentSpan1.spanContext(),
      attributes: { [BUGTRACK_LINK_TYPE]: 'previous_trace' },
    });

    childSpan2.end();
  });
});
