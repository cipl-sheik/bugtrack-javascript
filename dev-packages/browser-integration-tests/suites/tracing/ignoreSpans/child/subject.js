BugTrack.startSpan({ name: 'parent-span' }, () => {
  BugTrack.startSpan({ name: 'keep-me' }, () => {});

  // This child matches ignoreSpans —> dropped
  BugTrack.startSpan({ name: 'ignore-child' }, () => {
    // dropped
    BugTrack.startSpan({ name: 'ignore-grandchild-1' }, () => {
      // kept
      BugTrack.startSpan({ name: 'great-grandchild-1' }, () => {
        // dropped
        BugTrack.startSpan({ name: 'ignore-great-great-grandchild-1' }, () => {
          // kept
          BugTrack.startSpan({ name: 'great-great-great-grandchild-1' }, () => {});
        });
      });
    });
    // Grandchild is reparented to 'parent-span' —> kept
    BugTrack.startSpan({ name: 'grandchild-2' }, () => {});
  });

  // both dropped
  BugTrack.startSpan({ name: 'name-passes-but-op-not-span-1', op: 'ignored-op' }, () => {});
  BugTrack.startSpan(
    // bugtrack.op attribute has precedence over top op argument
    { name: 'name-passes-but-op-not-span-2', op: 'keep', attributes: { 'bugtrack.op': 'ignored-op' } },
    () => {},
  );

  // kept
  BugTrack.startSpan({ name: 'another-keeper' }, () => {});
});
