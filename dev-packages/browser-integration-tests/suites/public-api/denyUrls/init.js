import * as BugTrack from '@bugtrack/browser';

window.BugTrack = BugTrack;

window._errorCount = 0;

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  denyUrls: ['foo.js'],
  beforeSend: event => {
    window._errorCount++;
    return event;
  },
});
