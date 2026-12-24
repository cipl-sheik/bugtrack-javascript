fetch('http://bugtrack-test-site.example/api/test/', {
  headers: { 'bugtrack-trace': 'abc-123-1', baggage: 'bugtrack-trace_id=abc', traceparent: '00-abc-123-01' },
});
