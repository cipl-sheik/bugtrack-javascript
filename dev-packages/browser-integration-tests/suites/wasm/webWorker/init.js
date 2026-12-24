import * as BugTrack from '@bugtrack/browser';
import { wasmIntegration } from '@bugtrack/wasm';

window.BugTrack = BugTrack;

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  integrations: [wasmIntegration({ applicationKey: 'wasm-worker-app' })],
});

const worker = new Worker('/worker.js');

BugTrack.addIntegration(BugTrack.webWorkerIntegration({ worker }));

window.wasmWorker = worker;
