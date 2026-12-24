BugTrack.setContext('context_1', {
  foo: 'bar',
  baz: {
    qux: 'quux',
  },
});

BugTrack.setContext('context_2', {
  1: 'foo',
  bar: false,
});

BugTrack.setContext('context_3', null);
BugTrack.setContext('context_4');
BugTrack.setContext('context_5', NaN);
BugTrack.setContext('context_6', Math.PI);

BugTrack.captureMessage('multiple_contexts');
