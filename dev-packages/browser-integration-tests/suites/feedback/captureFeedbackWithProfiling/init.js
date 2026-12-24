import * as BugTrack from '@bugtrack/browser';
// Import these separately so that generatePlugin can handle them for CDN scenarios
// eslint-disable-next-line import/no-duplicates
import { browserProfilingIntegration } from '@bugtrack/browser';
// eslint-disable-next-line import/no-duplicates
import { feedbackIntegration } from '@bugtrack/browser';

window.BugTrack = BugTrack;

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  integrations: [
    BugTrack.browserTracingIntegration(),
    browserProfilingIntegration(),
    feedbackIntegration({
      tags: { from: 'integration init' },
    }),
  ],
  tracesSampleRate: 1.0,
  profileSessionSampleRate: 1,
  profileLifecycle: 'trace',
});
