BugTrack.setExtra('extra_1', {
  foo: 'bar',
  baz: {
    qux: 'quux',
  },
});

BugTrack.setExtra('extra_2', false);

BugTrack.captureMessage('multiple_extras');
