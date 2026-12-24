import { defineCloudflareOptions, serveTunnelIntegration } from '@bugtrack/cloudflare';

export default defineCloudflareOptions((env: { BUGTRACK_DSN: string }) => ({
  dsn: env.BUGTRACK_DSN,
  tracesSampleRate: 1,
  integrations: [serveTunnelIntegration()],
}));
