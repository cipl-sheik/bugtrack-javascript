import * as BugTrack from '@bugtrack/tanstackstart-react';

BugTrack.init({
  dsn: 'http://public@localhost:3031/1337',
  tracesSampleRate: 1,
});
