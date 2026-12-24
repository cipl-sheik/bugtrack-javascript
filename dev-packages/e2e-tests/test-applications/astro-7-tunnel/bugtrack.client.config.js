import * as BugTrack from '@bugtrack/astro';

BugTrack.init({
  dsn: 'http://public@localhost:3031/1337',
  tunnel: true,
  integrations: [BugTrack.browserTracingIntegration()],
  tracesSampleRate: 1,
});
