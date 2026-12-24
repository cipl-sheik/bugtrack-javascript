const btn1 = document.getElementById('btn1');

const btn2 = document.getElementById('btn2');

btn1?.addEventListener('click', () => {
  BugTrack.startNewTrace(() => {
    BugTrack.startSpan({ name: 'custom root span 1', op: 'custom' }, () => {});
  });
});

btn2?.addEventListener('click', () => {
  BugTrack.startNewTrace(() => {
    BugTrack.startSpan({ name: 'custom root span 2', op: 'custom' }, async () => {
      await fetch('http://bugtrack-test-external.io');
    });
  });
});
