import { startEventProxyServer } from '@bugtrack-internal/test-utils';

startEventProxyServer({
  port: 3031,
  proxyServerName: 'nextjs-16-cacheComponents',
});
