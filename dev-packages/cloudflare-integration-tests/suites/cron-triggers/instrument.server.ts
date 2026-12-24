import { cronTriggersIntegration, defineCloudflareOptions } from '@bugtrack/cloudflare';
import { monitorSlugs } from './monitorSlugs';

export default defineCloudflareOptions((env: { BUGTRACK_DSN: string; CACHE_CLIENT?: string }) => ({
  dsn: env.BUGTRACK_DSN,
  cacheClient: env.CACHE_CLIENT !== 'false',
  integrations: [cronTriggersIntegration({ monitorSlug: cron => monitorSlugs[cron] })],
}));
