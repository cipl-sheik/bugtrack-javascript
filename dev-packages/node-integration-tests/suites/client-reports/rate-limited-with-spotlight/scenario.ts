import * as BugTrack from '@bugtrack/node';

BugTrack.init();

// eslint-disable-next-line @typescript-eslint/no-floating-promises
(async () => {
  BugTrack.captureException(new Error('gets the rate limit'));
  await BugTrack.flush();
  BugTrack.captureException(new Error('dropped by the rate limit'));
})();
