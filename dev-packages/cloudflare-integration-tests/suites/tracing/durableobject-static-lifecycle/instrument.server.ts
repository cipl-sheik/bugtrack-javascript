import { defineCloudflareOptions } from '@bugtrack/cloudflare';

interface Env {
  BUGTRACK_DSN: string;
}

export default defineCloudflareOptions((env: Env) => ({
  dsn: env.BUGTRACK_DSN,
  tracesSampleRate: 1.0,
  traceLifecycle: 'static',
}));
