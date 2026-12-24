// Add measure before SDK initializes
import * as BugTrack from '@bugtrack/browser';
import { userTimingIntegration } from '@bugtrack/browser';

const end = performance.now();
performance.measure('Next.js-before-hydration', {
  duration: 1000,
  end,
});

window.BugTrack = BugTrack;

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  integrations: [BugTrack.browserTracingIntegration(), userTimingIntegration()],
  tracesSampleRate: 1,
});
