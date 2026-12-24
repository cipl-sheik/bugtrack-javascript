BugTrack.startSpan({ name: 'test-span', op: 'test' }, () => {
  BugTrack.startSpan({ name: 'test-child-span', op: 'test-child' }, () => {
    // noop
  });

  const inactiveSpan = BugTrack.startInactiveSpan({ name: 'test-inactive-span' });
  inactiveSpan.end();

  BugTrack.startSpanManual({ name: 'test-manual-span' }, span => {
    // 2 = SPAN_STATUS_ERROR. The message must be preserved as the `bugtrack.status.message`
    // attribute on the streamed span, since v2 statuses are reduced to ok/error.
    span.setStatus({ code: 2, message: 'Connection Refused' });
    span.end();
  });
});
