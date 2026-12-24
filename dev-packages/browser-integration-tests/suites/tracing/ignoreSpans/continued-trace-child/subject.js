const fetchButton = document.getElementById('fetch');

fetchButton.addEventListener('click', async () => {
  await BugTrack.startSpan({ name: 'ignored-click-listener', op: 'ui.interaction.click' }, async () => {
    await fetch('http://bugtrack-test-external.io');
  });
});

fetchButton.click();
