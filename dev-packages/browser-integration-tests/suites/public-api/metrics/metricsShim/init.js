import * as BugTrack from '@bugtrack/browser';

window.BugTrack = BugTrack;

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
});

// These should not actually work, but still not error out
BugTrack.metrics.count('test.counter', 1);
BugTrack.metrics.gauge('test.gauge', 42);
BugTrack.metrics.distribution('test.distribution', 200);
