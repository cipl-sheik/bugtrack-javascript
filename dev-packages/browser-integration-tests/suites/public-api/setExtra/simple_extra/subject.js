BugTrack.setExtra('simple_extra', {
  foo: 'bar',
  baz: {
    qux: 'quux',
  },
});

BugTrack.captureMessage('simple_extra');
