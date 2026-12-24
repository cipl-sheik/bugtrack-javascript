// This segment span matches ignoreSpans — segment + child should be dropped
BugTrack.startSpan({ name: 'ignore-segment' }, () => {
  BugTrack.startSpan({ name: 'child-of-ignored-segment' }, () => {});
});

// This segment span does NOT match — segment + child should be sent
BugTrack.startSpan({ name: 'normal-segment' }, () => {
  BugTrack.startSpan({ name: 'child-span' }, () => {});
});
