import * as BugTrack from '@bugtrack/node';
import { loggingTransport } from '@bugtrack-internal/node-integration-tests';

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  release: '1.0',
  tracesSampleRate: 1.0,
  transport: loggingTransport,
  ...(process.env.PI_DURABLE_RECORDING === 'off'
    ? { dataCollection: { genAI: { inputs: false, outputs: false } } }
    : {}),
  ...(process.env.PI_DURABLE_RECORDING === 'integration-off'
    ? { integrations: [BugTrack.piDurableIntegration({ recordInputs: false, recordOutputs: false })] }
    : {}),
});
