import { defineCloudflareOptions } from '@bugtrack/cloudflare';

export default defineCloudflareOptions((env: { BUGTRACK_DSN: string; SERVER_URL: string }) => ({
  dsn: env.BUGTRACK_DSN,
  release: '1.0.0',
  tracesSampleRate: 0.5,
  tracePropagationTargets: [env.SERVER_URL],
}));
