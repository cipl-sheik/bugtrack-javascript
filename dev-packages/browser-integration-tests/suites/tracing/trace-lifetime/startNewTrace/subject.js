const newTraceBtn = document.getElementById('newTrace');
newTraceBtn.addEventListener('click', async () => {
  BugTrack.startNewTrace(() => {
    BugTrack.startSpan({ op: 'ui.interaction.click', name: 'new-trace' }, async () => {
      await fetch('http://bugtrack-test-site.example');
    });
  });
});

const oldTraceBtn = document.getElementById('oldTrace');
oldTraceBtn.addEventListener('click', async () => {
  BugTrack.startSpan({ op: 'ui.interaction.click', name: 'old-trace' }, async () => {
    await fetch('http://bugtrack-test-site.example');
  });
});
