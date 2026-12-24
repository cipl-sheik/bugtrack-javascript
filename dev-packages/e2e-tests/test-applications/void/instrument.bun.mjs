import * as BugTrack from '@bugtrack/bun';

BugTrack.init({
  dsn: process.env.E2E_TEST_DSN,
  environment: 'qa',
  tunnel: 'http://localhost:3031/',
  tracesSampleRate: 1.0,
});
