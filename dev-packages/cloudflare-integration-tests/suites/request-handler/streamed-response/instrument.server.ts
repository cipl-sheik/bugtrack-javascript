import { defineCloudflareOptions } from '@bugtrack/cloudflare';

export default defineCloudflareOptions((env: { BUGTRACK_DSN: string }) => ({
  dsn: env.BUGTRACK_DSN,
  tracesSampleRate: 1.0,
  isStreamingResponse: response => (response.headers.get('content-type')?.startsWith('text/html') ? true : undefined),
}));
