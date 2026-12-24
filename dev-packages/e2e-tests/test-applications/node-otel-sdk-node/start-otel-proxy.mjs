import { startProxyServer } from '@bugtrack-internal/test-utils';

startProxyServer({
  port: 3032,
  proxyServerName: 'node-otel-sdk-node-otel',
});
