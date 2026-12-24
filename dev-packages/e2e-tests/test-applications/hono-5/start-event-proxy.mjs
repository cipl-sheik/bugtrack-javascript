import { startEventProxyServer } from '@bugtrack-internal/test-utils';

startEventProxyServer({
  port: 3031,
  proxyServerName: 'hono-5',
});
