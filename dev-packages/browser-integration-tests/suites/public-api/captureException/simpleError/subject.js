try {
  throw Error('test_simple_error');
} catch (err) {
  BugTrack.captureException(err);
}
