import { BUGTRACK_LINK_TYPE } from '@bugtrack/conventions/attributes';
import * as BugTrack from '@bugtrack/node';
import { loggingTransport } from '@bugtrack-internal/node-integration-tests';

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  release: '1.0',
  tracesSampleRate: 1.0,
  transport: loggingTransport,
});

const span1 = BugTrack.startInactiveSpan({ name: 'span1' });
span1.end();

BugTrack.startSpan({ name: 'rootSpan' }, rootSpan => {
  rootSpan.addLink({
    context: span1.spanContext(),
    attributes: { [BUGTRACK_LINK_TYPE]: 'previous_trace' },
  });
});
