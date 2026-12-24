import { defineNitroPlugin } from '#imports';
import { serveTunnelIntegration } from '@bugtrack/cloudflare';
import { bugtrackCloudflareNitroPlugin } from '@bugtrack/nuxt/module/plugins';

export default defineNitroPlugin(
  bugtrackCloudflareNitroPlugin({
    dsn: 'http://public@localhost:3031/1337',
    integrations: [serveTunnelIntegration()],
    tracesSampleRate: 1,
  }),
);
