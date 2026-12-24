import * as BugTrack from '@bugtrack/browser';

window.BugTrack = BugTrack;

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  tracesSampler: ({ attributes }) => {
    return attributes?.['bugtrack.op'] === 'custom.op' ? 1 : 0;
  },
});
