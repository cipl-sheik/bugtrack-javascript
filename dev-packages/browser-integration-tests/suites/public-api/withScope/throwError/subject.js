BugTrack.setTag('global', 'tag');
setTimeout(() => {
  BugTrack.withScope(scope => {
    scope.setTag('local', 'tag');
    throw new Error('test error');
  });
}, 10);
