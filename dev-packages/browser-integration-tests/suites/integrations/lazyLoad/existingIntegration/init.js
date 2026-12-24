import * as BugTrack from '@bugtrack/browser';
import { httpClientIntegration } from '@bugtrack/browser';

window.BugTrack = {
  ...BugTrack,
  // This would be done by the CDN bundle otherwise
  httpClientIntegration: httpClientIntegration,
};

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
});
