import * as BugTrack from '@bugtrack/nuxt';

BugTrack.init({
  dsn: 'http://public@localhost:3031/1337',
  tunnel: true,
  integrations: [BugTrack.browserTracingIntegration(), BugTrack.vueIntegration({ tracingOptions: { timeout: 500 } })],
  tracesSampleRate: 1,
});
