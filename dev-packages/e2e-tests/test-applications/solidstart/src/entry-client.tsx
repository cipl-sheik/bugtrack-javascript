// SOURCEMAP_MARKER_CLIENT
// @refresh reload
import * as BugTrack from '@bugtrack/solidstart';
import { solidRouterBrowserTracingIntegration } from '@bugtrack/solidstart/solidrouter';
import { StartClient, mount } from '@solidjs/start/client';

BugTrack.init({
  traceLifecycle: import.meta.env.VITE_E2E_TEST_TRACE_LIFECYCLE === 'static' ? 'static' : undefined,
  // We can't use env variables here, seems like they are stripped
  // out in production builds.
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  environment: 'qa', // dynamic sampling bias to keep transactions
  integrations: [solidRouterBrowserTracingIntegration()],
  tunnel: 'http://localhost:3031/', // proxy server
  // Performance Monitoring
  tracesSampleRate: 1.0, //  Capture 100% of the transactions
  debug: !!import.meta.env.DEBUG,
});

mount(() => <StartClient />, document.getElementById('app')!);
