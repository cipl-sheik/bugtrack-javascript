import * as BugTrack from '@bugtrack/browser';

window.BugTrack = BugTrack;

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  release: '0.1',
  integrations: [BugTrack.browserSessionIntegration({ lifecycle: 'route' })],
  initialScope: {
    user: {
      id: '1337',
      email: 'user@name.com',
      username: 'user1337',
    },
  },
});
