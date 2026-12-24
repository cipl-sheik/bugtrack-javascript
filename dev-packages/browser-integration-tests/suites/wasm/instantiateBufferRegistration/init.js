import * as BugTrack from '@bugtrack/browser';
import { wasmIntegration } from '@bugtrack/wasm';

window.BugTrack = BugTrack;

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  integrations: [wasmIntegration()],
  beforeSend: event => {
    window.events.push(event);
    return null;
  },
});
window.events = [];
