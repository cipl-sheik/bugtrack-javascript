import * as BugTrack from '@bugtrack/browser';
import { interactionsIntegration } from '@bugtrack/browser';

window.BugTrack = BugTrack;

BugTrack.init({
  traceLifecycle: 'static',
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  tracesSampleRate: 1,
  integrations: [BugTrack.browserTracingIntegration(), interactionsIntegration()],
});
