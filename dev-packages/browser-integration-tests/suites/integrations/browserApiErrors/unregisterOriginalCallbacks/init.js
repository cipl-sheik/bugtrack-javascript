import * as BugTrack from '@bugtrack/browser';

window.BugTrack = BugTrack;

const btn = document.getElementById('btn');

const myClickListener = () => {
  // eslint-disable-next-line no-console
  console.log('clicked');
};

btn.addEventListener('click', myClickListener);

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  integrations: [
    BugTrack.browserApiErrorsIntegration({
      unregisterOriginalCallbacks: true,
    }),
  ],
});

btn.addEventListener('click', myClickListener);
