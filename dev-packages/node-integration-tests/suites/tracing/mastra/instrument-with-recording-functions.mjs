import * as BugTrack from '@bugtrack/node';
import { loggingTransport } from '@bugtrack-internal/node-integration-tests';

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  release: '1.0',
  tracesSampleRate: 1.0,
  transport: loggingTransport,
  integrations: [
    BugTrack.mastraIntegration({
      recordInputs: ({ span }) => span.type === 'agent_run',
      // Mastra sets `output` only when the span ends, so this records outputs only if decided at start.
      recordOutputs: ({ span }) => span.output === undefined,
    }),
  ],
});
