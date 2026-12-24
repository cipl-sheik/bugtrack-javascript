BugTrack.startSpan({ name: 'some_transaction' }, () => {
  BugTrack.setMeasurement('metric.foo', 42, 'ms');
  BugTrack.setMeasurement('metric.bar', 1337, 'nanoseconds');
  BugTrack.setMeasurement('metric.baz', 99, 's');
  BugTrack.setMeasurement('metric.baz', 1, '');
});
