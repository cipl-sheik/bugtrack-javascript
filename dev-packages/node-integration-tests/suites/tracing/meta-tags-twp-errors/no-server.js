const { loggingTransport } = require('@bugtrack-internal/node-integration-tests');
const BugTrack = require('@bugtrack/node');

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  release: '1.0',
  transport: loggingTransport,
  beforeSend(event) {
    event.contexts = {
      ...event.contexts,
      traceData: {
        ...BugTrack.getTraceData(),
        metaTags: BugTrack.getTraceMetaTags(),
      },
    };
    return event;
  },
});

BugTrack.captureException(new Error('test error'));
