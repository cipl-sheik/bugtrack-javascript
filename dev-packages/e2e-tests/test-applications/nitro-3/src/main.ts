import * as BugTrack from '@bugtrack/browser';

// Let's us test trace propagation
BugTrack.init({
  environment: 'qa',
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  tunnel: 'http://localhost:3031/', // proxy server
  integrations: [BugTrack.browserTracingIntegration()],
  tracesSampleRate: 1.0,
});
