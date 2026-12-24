const el = document.querySelector('body');

BugTrack.setContext('non_serializable', el);

BugTrack.captureMessage('non_serializable');
