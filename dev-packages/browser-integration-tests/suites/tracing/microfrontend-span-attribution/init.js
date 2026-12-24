import * as BugTrack from '@bugtrack/browser';

window.BugTrack = BugTrack;

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  integrations: [BugTrack.browserTracingIntegration()],
  tracePropagationTargets: ['http://bugtrack-test-site.example'],
  tracesSampleRate: 1,
});

// Propagate MFE identity from current scope to span attributes.
// withScope() forks the current scope, so tags set on the fork are
// visible when fetch/XHR instrumentation creates spans synchronously.
const client = BugTrack.getClient();
client.on('spanStart', span => {
  const mfeName = BugTrack.getCurrentScope().getScopeData().tags['mfe.name'];
  if (mfeName) {
    span.setAttribute('mfe.name', mfeName);
  }
});
