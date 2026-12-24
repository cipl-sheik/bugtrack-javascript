import * as BugTrack from '@bugtrack/browser';

window.BugTrack = BugTrack;
window.bugtrackOpenFeatureIntegration = BugTrack.openFeatureIntegration();

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  integrations: [window.bugtrackOpenFeatureIntegration],
});

window.initialize = () => {
  return {
    getBooleanValue(flag, value) {
      let hook = new BugTrack.OpenFeatureIntegrationHook();
      hook.error({ flagKey: flag, defaultValue: false }, new Error('flag eval error'));
      return value;
    },
  };
};
