// store references to original, unwrapped built-ins in order to make assertions re: wrapped functions
import * as BugTrack from '@bugtrack/browser';

window.originalBuiltIns = {
  addEventListener: document.addEventListener,
};

window.BugTrack = BugTrack;

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
});
