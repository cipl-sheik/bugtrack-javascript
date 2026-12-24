import { BUGTRACK_SEGMENT_NAME_SOURCE } from '@bugtrack/conventions/attributes';
import * as BugTrack from '@bugtrack/browser';

window.BugTrack = BugTrack;

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  integrations: [BugTrack.browserTracingIntegration()],
  environment: 'production',
  tracesSampleRate: 1,
});

BugTrack.setUser({ id: 'user123' });

BugTrack.addEventProcessor(event => {
  event.transaction = 'testTransactionDSC';
  return event;
});

BugTrack.getActiveSpan().setAttribute(BUGTRACK_SEGMENT_NAME_SOURCE, 'custom');
