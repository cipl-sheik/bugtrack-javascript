import * as BugTrack from '@bugtrack/browser';

window.BugTrack = BugTrack;

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  ignoreSpans: [{ attributes: { 'http.response.status_code': 200 } }],
  tracesSampleRate: 1,
  debug: true,
});
