import { BUGTRACK_LINK_TYPE } from '@bugtrack/conventions/attributes';
import * as BugTrack from '@bugtrack/node';
import { loggingTransport } from '@bugtrack-internal/node-integration-tests';

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  release: '1.0',
  tracesSampleRate: 1.0,
  transport: loggingTransport,
});

const parentSpan1 = BugTrack.startInactiveSpan({ name: 'parent1' });
parentSpan1.end();

// eslint-disable-next-line @typescript-eslint/no-floating-promises
BugTrack.startSpan(
  {
    name: 'parent2',
    links: [{ context: parentSpan1.spanContext(), attributes: { [BUGTRACK_LINK_TYPE]: 'previous_trace' } }],
  },
  async () => {
    // eslint-disable-next-line @typescript-eslint/no-floating-promises
    BugTrack.startSpan({ name: 'child2.1' }, async childSpan1 => {
      childSpan1.end();
    });
  },
);
