import * as BugTrack from '@bugtrack/browser';

window.BugTrack = BugTrack;

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  integrations: [
    BugTrack.browserTracingIntegration({
      onRequestSpanEnd(span, { headers }) {
        if (headers) {
          span.setAttribute('hook.called.response-type', headers.get('x-response-type'));
        }
      },
    }),
  ],
  tracesSampleRate: 1,
});
