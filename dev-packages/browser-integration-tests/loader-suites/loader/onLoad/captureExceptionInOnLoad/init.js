BugTrack.onLoad(function () {
  // You _have_ to call BugTrack.init() before calling BugTrack.captureException() in BugTrack.onLoad()!
  BugTrack.init({ traceLifecycle: 'static' });
  BugTrack.captureException('Test exception');
});
