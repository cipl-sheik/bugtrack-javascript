BugTrack.withScope(() => {
  BugTrack.startSpan({ name: 'test_span_1' }, () => undefined);
  BugTrack.startSpan({ name: 'test_span_2' }, () => undefined);
});
