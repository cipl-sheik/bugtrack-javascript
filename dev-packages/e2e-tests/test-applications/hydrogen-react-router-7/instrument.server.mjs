import * as BugTrack from '@bugtrack/react-router';
BugTrack.init({
  dsn: 'https://examplePublicKey@o0.ingest.bugtrack.io/0',
  // Adds request headers and IP for users, for more info visit:
  // https://docs.bugtrack.io/platforms/javascript/guides/react-router/configuration/options/#dataCollection
  tracesSampleRate: 1.0,
  tunnel: `http://localhost:3031/`, // proxy server
});
