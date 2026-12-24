import * as BugTrack from '@bugtrack/cloudflare';

interface Env {
  BUGTRACK_DSN: string;
}

export default BugTrack.defineCloudflareOptions((env: Env) => ({
  dsn: env.BUGTRACK_DSN,
  tracesSampleRate: 1,
  // `dataCollection` records inputs by default. The integration options must win over it.
  integrations: [BugTrack.openAIIntegration({ recordInputs: false })],
}));
