const activeSpan = BugTrack.getActiveSpan();
const rootSpan = activeSpan && BugTrack.getRootSpan(activeSpan);
rootSpan?.updateName('new name');
