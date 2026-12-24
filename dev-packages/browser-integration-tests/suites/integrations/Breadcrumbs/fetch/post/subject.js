fetch('http://bugtrack-test.io/foo', {
  method: 'POST',
  body: '{"my":"body"}',
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
    Cache: 'no-cache',
  },
}).then(() => {
  BugTrack.captureException('test error');
});
