BugTrack.setUser({ id: 'qux' });
BugTrack.captureMessage('root_before');

BugTrack.withScope(scope => {
  scope.setTag('foo', false);
  BugTrack.captureMessage('outer_before');

  BugTrack.withScope(scope => {
    scope.setTag('bar', 10);
    scope.setUser(null);
    BugTrack.captureMessage('inner');
  });

  scope.setUser({ id: 'baz' });
  BugTrack.captureMessage('outer_after');
});

BugTrack.captureMessage('root_after');
