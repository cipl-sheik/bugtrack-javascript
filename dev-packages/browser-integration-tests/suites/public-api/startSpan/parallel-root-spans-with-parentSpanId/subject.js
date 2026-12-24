BugTrack.getCurrentScope().setPropagationContext({
  parentSpanId: '1234567890123456',
  traceId: '12345678901234567890123456789012',
  sampleRand: Math.random(),
});

BugTrack.startSpan({ name: 'test_span_1' }, () => undefined);
BugTrack.startSpan({ name: 'test_span_2' }, () => undefined);
