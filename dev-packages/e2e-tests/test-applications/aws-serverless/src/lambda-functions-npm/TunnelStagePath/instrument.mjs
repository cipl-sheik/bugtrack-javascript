import * as BugTrack from '@bugtrack/aws-serverless';

BugTrack.init({
  dsn: process.env.BUGTRACK_DSN,
  debug: true,
  // Served on an API Gateway stage named `prod`, where the browser posts to `/prod/<path>`.
  integrations: [BugTrack.serveTunnelIntegration({ basePath: '/prod' })],
});
