import * as BugTrack from '@bugtrack/node';

BugTrack.init({
  environment: 'qa', // dynamic sampling bias to keep transactions
  dsn: process.env.E2E_TEST_DSN,
});

const eventId = BugTrack.captureException(new Error('BugTrack Debug ID E2E Test Error'));

process.stdout.write(eventId);
