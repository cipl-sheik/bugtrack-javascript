BugTrack.setTags({
  tag_1: {},
  tag_2: [],
  tag_3: ['a', new Map()],
  tag_4: () => {},
});

BugTrack.captureMessage('non_primitives');
