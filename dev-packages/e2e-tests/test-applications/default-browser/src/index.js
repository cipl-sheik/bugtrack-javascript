import * as BugTrack from '@bugtrack/browser';

BugTrack.init({
  traceLifecycle: process.env.E2E_TEST_TRACE_LIFECYCLE === 'static' ? 'static' : undefined,
  dsn: process.env.E2E_TEST_DSN,
  integrations: [BugTrack.browserTracingIntegration()],
  tracesSampleRate: 1.0,
  release: 'e2e-test',
  environment: 'qa',
  tunnel: 'http://localhost:3031',
});

document.getElementById('exception-button').addEventListener('click', () => {
  throw new Error('I am an error!');
});

document.getElementById('navigation-link').addEventListener('click', () => {
  document.getElementById('navigation-target').scrollIntoView({ behavior: 'smooth' });
});
