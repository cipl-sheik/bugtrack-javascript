import * as BugTrack from '@bugtrack/browser';

window.BugTrack = BugTrack;
window.bugtrackOpenFeatureIntegration = BugTrack.openFeatureIntegration();

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  tracesSampleRate: 1.0,
  integrations: [
    window.bugtrackOpenFeatureIntegration,
    BugTrack.browserTracingIntegration({ instrumentNavigation: false, instrumentPageLoad: false }),
  ],
});

window.initialize = () => {
  return {
    getBooleanValue(flag, value) {
      let hook = new BugTrack.OpenFeatureIntegrationHook();
      hook.after(null, { flagKey: flag, value: value });
      return value;
    },
  };
};
