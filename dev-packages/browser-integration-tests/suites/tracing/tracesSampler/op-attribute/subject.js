BugTrack.startSpan({ name: 'span-with-unsampled-op', op: 'other.op' }, () => {});
BugTrack.startSpan({ name: 'span-with-sampled-op', op: 'custom.op' }, () => {});
