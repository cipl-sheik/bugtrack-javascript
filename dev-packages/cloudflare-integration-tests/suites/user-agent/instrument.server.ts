import { defineCloudflareOptions } from '@bugtrack/cloudflare';

interface Env {
  BUGTRACK_DSN: string;
  SERVER_URL: string;
}

export default defineCloudflareOptions((env: Env) => ({
  dsn: env.BUGTRACK_DSN,
  tunnel: env.SERVER_URL,
}));
