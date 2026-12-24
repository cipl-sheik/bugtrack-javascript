import * as BugTrack from '@bugtrack/browser';

window.BugTrack = BugTrack;

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  ignoreSpans: [{ attributes: { document_hid_once: true } }, { attributes: { render_duration: 150 } }],
  tracesSampleRate: 1,
  debug: true,
});
