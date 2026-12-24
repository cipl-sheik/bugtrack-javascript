import { defineCloudflareOptions } from '@bugtrack/cloudflare';

// `rpcTracePropagationBindings` is deliberately absent, the Vite plugin derives `COUNTER` on its own.
export default defineCloudflareOptions((env: { BUGTRACK_DSN: string }) => ({
  dsn: env.BUGTRACK_DSN,
  tracesSampleRate: 1.0,
}));
