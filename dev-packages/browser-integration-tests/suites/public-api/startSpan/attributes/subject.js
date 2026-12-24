async function run() {
  BugTrack.startSpan({ name: 'parent_span' }, () => {
    BugTrack.startSpan({ name: 'child_span', attributes: { someAttribute: '' } }, () => {
      // whatever a user would do here
    });
  });
}

(async () => {
  await run();
})();
