import * as BugTrack from '@bugtrack/browser';

// Initialize BugTrack with webWorker integration
BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
});

const worker = new Worker('/worker.js');

BugTrack.addIntegration(BugTrack.webWorkerIntegration({ worker }));

const btnError = document.getElementById('errWorker');
const btnRejection = document.getElementById('rejectionWorker');

btnError.addEventListener('click', () => {
  worker.postMessage({
    type: 'throw-error',
  });
});

btnRejection.addEventListener('click', () => {
  worker.postMessage({
    type: 'throw-rejection',
  });
});
