BugTrack.onLoad(function () {
  // this should be called _after_ window.bugtrackOnLoad
  BugTrack.captureException(`Test exception: ${BugTrack.getClient().getOptions().tracesSampleRate}`);
});
