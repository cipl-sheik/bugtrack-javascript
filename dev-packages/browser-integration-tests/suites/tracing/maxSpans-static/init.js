import * as BugTrack from '@bugtrack/browser';

window.BugTrack = BugTrack;

BugTrack.init({
  traceLifecycle: 'static',
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  tracesSampleRate: 1,
});

BugTrack.startSpan({ name: 'parent' }, () => {
  for (let i = 0; i < 5000; i++) {
    BugTrack.startInactiveSpan({ name: `child ${i}` }).end();
  }
});
