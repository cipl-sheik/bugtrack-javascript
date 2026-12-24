import * as BugTrack from '@bugtrack/browser';

window.BugTrack = BugTrack;
window.bugtrackLDIntegration = BugTrack.launchDarklyIntegration();

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  tracesSampleRate: 1.0,
  integrations: [
    BugTrack.browserTracingIntegration({ instrumentNavigation: false, instrumentPageLoad: false }),
    window.bugtrackLDIntegration,
  ],
});

// Manually mocking this because LD only has mock test utils for the React SDK.
// Also, no SDK has mock utils for FlagUsedHandler's.
const MockLaunchDarkly = {
  initialize(_clientId, context, options) {
    const flagUsedHandler = options.inspectors ? options.inspectors[0].method : undefined;

    return {
      variation(key, defaultValue) {
        if (flagUsedHandler) {
          flagUsedHandler(key, { value: defaultValue }, context);
        }
        return defaultValue;
      },
    };
  },
};

window.initializeLD = () => {
  return MockLaunchDarkly.initialize(
    'example-client-id',
    { kind: 'user', key: 'example-context-key' },
    { inspectors: [BugTrack.buildLaunchDarklyFlagUsedHandler()] },
  );
};
