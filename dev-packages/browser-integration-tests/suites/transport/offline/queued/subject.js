setTimeout(() => {
  BugTrack.captureMessage(`foo ${Math.random()}`);
}, 500);
