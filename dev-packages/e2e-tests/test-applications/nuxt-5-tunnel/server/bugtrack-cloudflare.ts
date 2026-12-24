import { serveTunnelIntegration } from '@bugtrack/cloudflare';
import { bugtrackCloudflareNitroPlugin } from '@bugtrack/nuxt/module/plugins';
import { definePlugin } from 'nitro';

export default definePlugin(
  bugtrackCloudflareNitroPlugin({
    dsn: 'http://public@localhost:3031/1337',
    integrations: [serveTunnelIntegration()],
    tracesSampleRate: 1,
  }),
);
