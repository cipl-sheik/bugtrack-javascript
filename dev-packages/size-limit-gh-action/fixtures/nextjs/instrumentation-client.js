import * as BugTrack from '@bugtrack/nextjs';

BugTrack.init({
  dsn: 'https://public@example.com/1',
  integrations: [BugTrack.browserTracingIntegration()],
  tracesSampleRate: 1,
});
