window._testBaseTimestamp = performance.timeOrigin / 1000;

BugTrack.onLoad(function () {
  BugTrack.init({ traceLifecycle: 'static' });
});
