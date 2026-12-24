import * as BugTrack from '@bugtrack/browser';

window.BugTrack = BugTrack;

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  integrations: [BugTrack.browserTracingIntegration()],
  tracePropagationTargets: [/.*/],
  environment: 'production',
  tracesSampleRate: 1,
});

const scope = BugTrack.getCurrentScope();
scope.setUser({ id: 'user123' });
scope.addEventProcessor(event => {
  event.transaction = 'testTransactionDSC';
  return event;
});
