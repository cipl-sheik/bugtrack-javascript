const newTraceBtn = document.getElementById('newTrace');
newTraceBtn.addEventListener('click', async () => {
  BugTrack.startNewTrace(() => {
    // We want to ensure the new trace is sampled, so we force the sample_rand to a value above 0.9
    BugTrack.getCurrentScope().setPropagationContext({
      ...BugTrack.getCurrentScope().getPropagationContext(),
      sampleRand: 0.85,
    });
    BugTrack.startSpan({ op: 'ui.interaction.click', name: 'new-trace' }, async () => {
      await fetch('http://bugtrack-test-site.example');
    });
  });
});
