import * as BugTrack from '@bugtrack/nextjs';

BugTrack.init({
  environment: 'qa',
  dsn: process.env.BUGTRACK_DSN,
  tunnel: `http://localhost:3031/`,
  tracesSampleRate: 1.0,
});
