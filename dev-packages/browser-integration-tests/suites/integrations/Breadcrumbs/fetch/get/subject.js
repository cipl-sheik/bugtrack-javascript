fetch('http://bugtrack-test.io/foo').then(() => {
  BugTrack.captureException('test error');
});
