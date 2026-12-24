import { defineCloudflareOptions } from '@bugtrack/cloudflare';

export default defineCloudflareOptions((env: { BUGTRACK_DSN: string; TRACES_SAMPLE_RATE: string }) => ({
  dsn: env.BUGTRACK_DSN,
  tracesSampleRate: env.TRACES_SAMPLE_RATE ? Number(env.TRACES_SAMPLE_RATE) : undefined,
}));
