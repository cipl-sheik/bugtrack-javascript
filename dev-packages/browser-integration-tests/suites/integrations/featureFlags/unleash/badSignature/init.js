import * as BugTrack from '@bugtrack/browser';

window.UnleashClient = class {
  isEnabled(x) {
    return x;
  }
};

window.BugTrack = BugTrack;
window.bugtrackUnleashIntegration = BugTrack.unleashIntegration({ featureFlagClientClass: window.UnleashClient });

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  integrations: [window.bugtrackUnleashIntegration],
  debug: true, // Required to test logging.
});
