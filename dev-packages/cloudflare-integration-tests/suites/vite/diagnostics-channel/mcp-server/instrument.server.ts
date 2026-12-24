import * as BugTrack from '@bugtrack/cloudflare';
import { mcpFeedbackIntegration } from '@bugtrack/mcp';

interface Env {
  BUGTRACK_DSN: string;
}

export default BugTrack.defineCloudflareOptions((env: Env) => ({
  dsn: env.BUGTRACK_DSN,
  tracesSampleRate: 1,
  integrations: [mcpFeedbackIntegration()],
}));
