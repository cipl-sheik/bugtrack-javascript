import * as BugTrack from '@bugtrack/node';
import { loggingTransport } from '@bugtrack-internal/node-integration-tests';

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  release: '1.0',
  tracesSampleRate: 1.0,
  // Spans that ignored the graph's decision would record.
  dataCollection: { genAI: { inputs: true, outputs: true } },
  transport: loggingTransport,
  integrations: [
    BugTrack.langGraphIntegration({
      recordInputs: ({ config }) => config?.configurable?.privacy === 'public',
      recordOutputs: () => BugTrack.getCurrentScope().getScopeData().tags.privacy === 'public',
    }),
  ],
});
