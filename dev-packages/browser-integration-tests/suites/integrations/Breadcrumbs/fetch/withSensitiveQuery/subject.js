fetch('http://bugtrack-test.io/foo?token=sensitive-token-value&page=1').then(() => {
  BugTrack.captureException('test error');
});
