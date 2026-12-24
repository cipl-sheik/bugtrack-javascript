import * as BugTrack from '@bugtrack/browser';

document.getElementById('open').addEventListener('click', () => {
  BugTrack.getClient().emit('openFeedbackWidget');
});

document.getElementById('send').addEventListener('click', () => {
  BugTrack.getClient().emit('beforeSendFeedback');
});
