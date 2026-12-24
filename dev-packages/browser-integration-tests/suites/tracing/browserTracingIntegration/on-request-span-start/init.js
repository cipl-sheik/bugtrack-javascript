import * as BugTrack from '@bugtrack/browser';

window.BugTrack = BugTrack;

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  integrations: [
    BugTrack.browserTracingIntegration({
      onRequestSpanStart(span, { headers }) {
        if (headers) {
          span.setAttribute('hook.called.headers', headers.get('foo'));
        }
      },
    }),
  ],
  tracesSampleRate: 1,
});
