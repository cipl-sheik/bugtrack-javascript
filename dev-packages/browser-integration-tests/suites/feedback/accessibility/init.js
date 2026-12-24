import * as BugTrack from '@bugtrack/browser';
import { feedbackIntegration } from '@bugtrack/browser';

window.BugTrack = BugTrack;

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  integrations: [feedbackIntegration({ colorScheme: 'light' })],
});
