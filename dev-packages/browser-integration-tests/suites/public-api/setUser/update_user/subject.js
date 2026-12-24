BugTrack.setUser({
  id: 'foo',
  ip_address: 'bar',
});

BugTrack.captureMessage('first_user');

BugTrack.setUser({
  id: 'baz',
});

BugTrack.captureMessage('second_user');
