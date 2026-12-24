import * as BugTrack from '@bugtrack/sveltekit';

BugTrack.init({
  dsn: 'http://public@localhost:3031/1337',
  tunnel: true,
  tracesSampleRate: 1,
});

export const handleError = BugTrack.handleErrorWithBugTrack();
