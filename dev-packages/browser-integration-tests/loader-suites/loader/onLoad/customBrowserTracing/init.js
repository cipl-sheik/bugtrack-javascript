window._testBaseTimestamp = performance.timeOrigin / 1000;

BugTrack.onLoad(function () {
  BugTrack.init({
    traceLifecycle: 'static',
    integrations: [
      // Without this syntax, this will be re-written by the test framework
      window['BugTrack'].browserTracingIntegration(),
    ],
    tracePropagationTargets: ['http://localhost:1234'],
  });
});
