import * as BugTrack from '@bugtrack/browser';
import { interactionsIntegration } from '@bugtrack/browser';

window.BugTrack = BugTrack;

BugTrack.init({
  traceLifecycle: 'static',
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  integrations: [
    BugTrack.browserTracingIntegration({
      enableLongTask: false,
    }),
    interactionsIntegration(),
    BugTrack.spotlightBrowserIntegration(),
  ],
  tracesSampleRate: 1,
});
