import * as BugTrack from '@bugtrack/browser';
import { httpClientIntegration } from '@bugtrack/browser';

window.BugTrack = BugTrack;

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  integrations: [httpClientIntegration()],
  tracesSampleRate: 1,
  dataCollection: {
    cookies: false,
    httpHeaders: { request: false, response: false },
  },
});
