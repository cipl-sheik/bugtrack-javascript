import * as BugTrack from '@bugtrack/browser';

// Minimal mock GrowthBook class for tests
window.GrowthBook = class {
  constructor() {
    this._onFlags = Object.create(null);
    this._featureValues = Object.create(null);
  }

  isOn(featureKey) {
    return !!this._onFlags[featureKey];
  }

  getFeatureValue(featureKey, defaultValue) {
    return Object.prototype.hasOwnProperty.call(this._featureValues, featureKey)
      ? this._featureValues[featureKey]
      : defaultValue;
  }

  // Helpers for tests
  __setOn(featureKey, value) {
    this._onFlags[featureKey] = !!value;
  }

  __setFeatureValue(featureKey, value) {
    this._featureValues[featureKey] = value;
  }
};

window.BugTrack = BugTrack;
window.bugtrackGrowthBookIntegration = BugTrack.growthbookIntegration({ growthbookClass: window.GrowthBook });

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  integrations: [window.bugtrackGrowthBookIntegration],
});
