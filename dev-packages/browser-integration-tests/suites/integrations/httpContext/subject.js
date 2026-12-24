BugTrack.startSpan({ name: 'parent-span', op: 'test' }, () => {
  BugTrack.startSpan({ name: 'child-span', op: 'test-child' }, () => {
    // noop
  });
});

window.BugTrack.captureException(new Error('test error'));
