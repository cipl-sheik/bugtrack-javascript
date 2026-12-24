window.bugtrackOnLoad = function () {
  BugTrack.init({ traceLifecycle: 'static' });

  window.__bugtrackLoaded = true;
};
