import * as BugTrack from '@bugtrack/browser';

window.BugTrack = BugTrack;

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  tracesSampleRate: 1,
  dataCollection: { userInfo: false },
  _metadata: {
    sdk: {
      settings: {
        infer_ip: 'auto',
      },
    },
  },
});
