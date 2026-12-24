BugTrack.metrics.count('test.counter', 1, { attributes: { endpoint: '/api/test' } });
BugTrack.metrics.gauge('test.gauge', 42, { unit: 'millisecond', attributes: { server: 'test-1' } });
BugTrack.metrics.distribution('test.distribution', 200, { unit: 'second', attributes: { priority: 'high' } });

BugTrack.startSpan({ name: 'test-span', op: 'test' }, () => {
  BugTrack.metrics.count('test.span.counter', 1, { attributes: { operation: 'test' } });
});

BugTrack.setUser({ id: 'user-123', email: 'test@example.com', username: 'testuser' });
BugTrack.metrics.count('test.user.counter', 1, { attributes: { action: 'click' } });

BugTrack.setAttribute('scope_attribute_1', 1);
BugTrack.setAttributes({ scope_attribute_2: { value: 'test' }, scope_attribute_3: { value: 38, unit: 'gigabyte' } });
BugTrack.metrics.count('test.scope.attributes.counter', 1, { attributes: { action: 'click' } });

BugTrack.flush();
