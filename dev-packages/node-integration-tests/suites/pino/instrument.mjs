import * as BugTrack from '@bugtrack/node';

BugTrack.init({
  dsn: process.env.BUGTRACK_DSN,
  release: '1.0',
  tracesSampleRate: 1.0,
  integrations: [BugTrack.pinoIntegration({ error: { levels: ['error', 'fatal'] } })],
});
