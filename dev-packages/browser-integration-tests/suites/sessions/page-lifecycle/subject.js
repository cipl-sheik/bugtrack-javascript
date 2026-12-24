let clickCount = 0;

document.getElementById('navigate').addEventListener('click', () => {
  clickCount++;
  // Each click navigates to a different page
  history.pushState({}, '', `/page-${clickCount}`);
});

document.getElementById('manual-session').addEventListener('click', () => {
  BugTrack.startSession();
  BugTrack.captureException('Test error from manual session');
});

document.getElementById('error').addEventListener('click', () => {
  throw new Error('Test error from error button');
});
