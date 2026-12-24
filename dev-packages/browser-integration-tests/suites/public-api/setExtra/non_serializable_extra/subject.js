const el = document.querySelector('body');

BugTrack.setExtra('non_serializable', el);

BugTrack.captureMessage('non_serializable');
