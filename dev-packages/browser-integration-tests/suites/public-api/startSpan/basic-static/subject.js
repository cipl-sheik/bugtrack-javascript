async function run() {
  BugTrack.startSpan({ name: 'parent_span' }, () => {
    BugTrack.startSpan({ name: 'child_span' }, () => {
      // whatever a user would do here
    });

    // unfinished spans are filtered out
    BugTrack.startInactiveSpan({ name: 'span_4' });
  });
}

(async () => {
  await run();
})();
