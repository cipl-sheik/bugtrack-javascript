// This segment span matches ignoreSpans via attributes — segment + child should be dropped
BugTrack.startSpan({ name: 'health-check', attributes: { 'http.response.status_code': 200 } }, () => {
  BugTrack.startSpan({ name: 'child-of-ignored' }, () => {});
});

// This segment span does NOT match — segment + child should be sent
BugTrack.startSpan({ name: 'normal-segment', attributes: { 'http.response.status_code': 500 } }, () => {
  BugTrack.startSpan({ name: 'child-span' }, () => {});
});
