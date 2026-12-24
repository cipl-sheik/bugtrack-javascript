import * as BugTrack from '@bugtrack/browser';
// Import this separately so that generatePlugin can handle it for CDN scenarios
import { feedbackIntegration } from '@bugtrack/browser';

window.BugTrack = BugTrack;

BugTrack.init({
  traceLifecycle: 'static',
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  integrations: [BugTrack.browserTracingIntegration(), feedbackIntegration()],
  tracePropagationTargets: ['http://bugtrack-test-site.example'],
  tracesSampleRate: 1,
});
