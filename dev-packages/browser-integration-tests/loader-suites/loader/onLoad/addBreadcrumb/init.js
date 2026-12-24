BugTrack.onLoad(function () {
  BugTrack.init({ traceLifecycle: 'static' });
  BugTrack.addBreadcrumb({
    category: 'auth',
    message: 'testing loader',
    level: 'error',
  });
});
