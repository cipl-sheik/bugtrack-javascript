BugTrack.setTag('tag_1', 'foo');
BugTrack.setTag('tag_2', Math.PI);
BugTrack.setTag('tag_3', false);
BugTrack.setTag('tag_4', null);
BugTrack.setTag('tag_5', undefined);
BugTrack.setTag('tag_6', -1);

BugTrack.captureMessage('primitive_tags');
