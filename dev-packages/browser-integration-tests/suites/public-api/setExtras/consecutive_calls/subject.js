BugTrack.setExtras({ extra: [] });
BugTrack.setExtras({ null: 0 });
BugTrack.setExtras({
  obj: {
    foo: ['bar', 'baz', 1],
  },
});
BugTrack.setExtras({ [null]: Infinity });
BugTrack.setExtras({ [Infinity]: 2 });

BugTrack.captureMessage('consecutive_calls');
