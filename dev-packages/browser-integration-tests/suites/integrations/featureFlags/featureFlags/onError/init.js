import * as BugTrack from '@bugtrack/browser';

window.BugTrack = BugTrack;

// Not using this as we want to test the getIntegrationByName() approach
// window.bugtrackFeatureFlagsIntegration = BugTrack.featureFlagsIntegration();

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  integrations: [BugTrack.featureFlagsIntegration()],
});
