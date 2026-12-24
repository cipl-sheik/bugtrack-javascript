window.__bugtrackOnLoad = 0;

setTimeout(() => {
  BugTrack.onLoad(function () {
    window.__hadBugTrack = window.bugtrackIsLoaded();

    BugTrack.init({
      traceLifecycle: 'static',
      sampleRate: 0.5,
    });

    window.__bugtrackOnLoad++;
  });
});

window.bugtrackIsLoaded = () => {
  const __bugtrack = window.__BUGTRACK__;

  // If there is a global __BUGTRACK__ that means that in any of the callbacks init() was already invoked
  return !!(!(typeof __bugtrack === 'undefined') && __bugtrack.version && !!__bugtrack[__bugtrack.version]);
};
