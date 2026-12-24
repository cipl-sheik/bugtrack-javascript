BugTrack.captureMessage('no_user');

BugTrack.setUser({
  id: 'foo',
  ip_address: 'bar',
  other_key: 'baz',
});

BugTrack.captureMessage('user');

BugTrack.setUser(null);

BugTrack.captureMessage('unset_user');
