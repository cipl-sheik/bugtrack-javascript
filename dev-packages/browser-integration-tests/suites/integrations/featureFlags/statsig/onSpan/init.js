import * as BugTrack from '@bugtrack/browser';

class MockStatsigClient {
  constructor() {
    this._gateEvaluationListeners = [];
    this._mockGateValues = {};
  }

  on(event, listener) {
    this._gateEvaluationListeners.push(listener);
  }

  checkGate(name) {
    const value = this._mockGateValues[name] || false; // unknown features default to false.
    this._gateEvaluationListeners.forEach(listener => {
      listener({ gate: { name, value } });
    });
    return value;
  }

  setMockGateValue(name, value) {
    this._mockGateValues[name] = value;
  }
}

window.statsigClient = new MockStatsigClient();

window.BugTrack = BugTrack;
window.bugtrackStatsigIntegration = BugTrack.statsigIntegration({ featureFlagClient: window.statsigClient });

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  tracesSampleRate: 1.0,
  integrations: [
    window.bugtrackStatsigIntegration,
    BugTrack.browserTracingIntegration({ instrumentNavigation: false, instrumentPageLoad: false }),
  ],
});
