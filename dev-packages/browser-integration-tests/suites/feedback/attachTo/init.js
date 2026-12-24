import * as BugTrack from '@bugtrack/browser';
// Import this separately so that generatePlugin can handle it for CDN scenarios
import { feedbackIntegration } from '@bugtrack/browser';

const feedback = feedbackIntegration({
  autoInject: false,
});

window.BugTrack = BugTrack;
window.feedback = feedback;

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  integrations: [feedback],
});

feedback.attachTo('#custom-feedback-button');
