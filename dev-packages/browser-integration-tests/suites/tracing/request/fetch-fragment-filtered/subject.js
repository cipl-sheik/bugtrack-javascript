document.getElementById('btnFragment').addEventListener('click', async () => {
  await BugTrack.startSpan({ name: 'rootSpan' }, () =>
    fetch('http://bugtrack-test-site.example/callback?id=1#access_token=abc123&state=xyz'),
  );
});
