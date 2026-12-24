import * as BugTrack from '@bugtrack/aws-serverless';
import { loggingTransport } from '@bugtrack-internal/node-integration-tests';

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  release: '1.0',
  tracesSampleRate: 1.0,
  dataCollection: { genAI: { inputs: false, outputs: false } },
  integrations: [BugTrack.awsIntegration({ recordInputs: true, recordOutputs: true })],
  transport: loggingTransport,
});
