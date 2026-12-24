BugTrack.forceLoad();

setTimeout(() => {
  BugTrack.onLoad(function () {
    BugTrack.captureException('Test exception');
  });
}, 200);
