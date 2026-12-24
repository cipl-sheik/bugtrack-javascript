import * as BugTrack from '@bugtrack/node';

// eslint-disable-next-line @typescript-eslint/no-floating-promises
BugTrack.startSpan({ name: 'test_transaction' }, async () => {
  await fetch(`${process.env.SERVER_URL}/api/v0`);
  await fetch(`${process.env.SERVER_URL}/api/v1`);
});
