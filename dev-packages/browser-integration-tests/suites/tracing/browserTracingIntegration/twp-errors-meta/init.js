import * as BugTrack from '@bugtrack/browser';

window.BugTrack = BugTrack;

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  integrations: integrations => {
    integrations.push(BugTrack.browserTracingIntegration());
    return integrations.filter(i => i.name !== 'BrowserSession');
  },
  tracesSampleRate: 0,
});
