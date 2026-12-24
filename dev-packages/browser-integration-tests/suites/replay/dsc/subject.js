import * as BugTrack from '@bugtrack/browser';

window._triggerError = function (errorCount) {
  BugTrack.captureException(new Error(`This is error #${errorCount}`));
};
