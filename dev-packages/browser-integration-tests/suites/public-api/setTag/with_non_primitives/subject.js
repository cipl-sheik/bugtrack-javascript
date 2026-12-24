BugTrack.setTag('tag_1', {});
BugTrack.setTag('tag_2', []);
BugTrack.setTag('tag_3', ['a', new Map()]);
BugTrack.setTag('tag_4');
BugTrack.setTag('tag_5', () => {});

BugTrack.captureMessage('non_primitives');
