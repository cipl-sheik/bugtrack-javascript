setTimeout(() => {
  BugTrack.withScope(scope => {
    scope.setTag('to', 'a');
    BugTrack.captureException(new Error('Error a'));
  });
  BugTrack.withScope(scope => {
    scope.setTag('to', 'b');
    BugTrack.captureException(new Error('Error b'));
  });
}, 0);
