import * as BugTrack from '@bugtrack/aws-serverless';

BugTrack.init({
  dsn: process.env.BUGTRACK_DSN,
  debug: true,
  integrations: [BugTrack.serveTunnelIntegration()],
});
