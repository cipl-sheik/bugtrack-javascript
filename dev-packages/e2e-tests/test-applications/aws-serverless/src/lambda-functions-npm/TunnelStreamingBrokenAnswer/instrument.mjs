import * as BugTrack from '@bugtrack/aws-serverless';

BugTrack.init({
  // The test's ingest on this port answers 200 and then breaks off mid-body.
  dsn: process.env.BUGTRACK_DSN.replace(':3031/', ':3033/'),
  debug: true,
  integrations: [BugTrack.serveTunnelIntegration()],
});
