const activeSpan = BugTrack.getActiveSpan();
const rootSpan = activeSpan && BugTrack.getRootSpan(activeSpan);

BugTrack.updateSpanName(rootSpan, 'new name');
