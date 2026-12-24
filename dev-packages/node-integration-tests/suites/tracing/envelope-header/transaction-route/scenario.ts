import { BUGTRACK_SEGMENT_NAME_SOURCE, BUGTRACK_OP } from '@bugtrack/conventions/attributes';
import * as BugTrack from '@bugtrack/node';
import { loggingTransport } from '@bugtrack-internal/node-integration-tests';

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  release: '1.0',
  tracePropagationTargets: [/\/v0/, 'v1'],
  tracesSampleRate: 1,
  transport: loggingTransport,
});

BugTrack.startSpan(
  {
    name: 'GET /route',
    attributes: {
      'http.request.method': 'GET',
      'http.route': '/route',
      [BUGTRACK_OP]: 'http.server',
      [BUGTRACK_SEGMENT_NAME_SOURCE]: 'route',
    },
  },
  () => {
    // noop
  },
);
