import * as BugTrack from '@bugtrack/remix/v3/client';

BugTrack.init({
  dsn: 'http://public@localhost:3031/1337',
  tunnel: true,
  tracesSampleRate: 1,
});
