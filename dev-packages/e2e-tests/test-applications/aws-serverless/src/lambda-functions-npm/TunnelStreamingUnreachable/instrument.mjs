import * as BugTrack from '@bugtrack/aws-serverless';

BugTrack.init({
  // Nothing listens on this port, so forwarding a tunnel request fails after the tunnel claimed it.
  dsn: process.env.BUGTRACK_DSN.replace(':3031/', ':3032/'),
  debug: true,
  integrations: [BugTrack.serveTunnelIntegration()],
});
