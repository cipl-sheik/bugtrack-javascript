/* @refresh reload */
import * as BugTrack from '@bugtrack/solid';
import { render } from 'solid-js/web';
import App from './app';
import './index.css';

BugTrack.init({
  traceLifecycle: import.meta.env.PUBLIC_E2E_TEST_TRACE_LIFECYCLE === 'static' ? 'static' : undefined,
  dsn: import.meta.env.PUBLIC_E2E_TEST_DSN,
  debug: true,
  environment: 'qa', // dynamic sampling bias to keep transactions
  integrations: [BugTrack.browserTracingIntegration()],
  release: 'e2e-test',
  tunnel: 'http://localhost:3031/', // proxy server
  tracesSampleRate: 1.0,
});

render(() => <App />, document.getElementById('root'));
