window.fetchAndCapture = async () => {
  try {
    await fetch('http://bugtrack-test-external.io/does-not-exist');
  } catch (error) {
    window.fetchErrorHasStack = error.stack !== undefined;
    BugTrack.captureException(error);
  }
};
