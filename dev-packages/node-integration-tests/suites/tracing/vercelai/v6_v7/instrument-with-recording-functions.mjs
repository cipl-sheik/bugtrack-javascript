import * as BugTrack from '@bugtrack/node';
import { loggingTransport } from '@bugtrack-internal/node-integration-tests';

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  release: '1.0',
  tracesSampleRate: 1.0,
  transport: loggingTransport,
  integrations: [
    BugTrack.vercelAIIntegration({
      recordInputs: () => BugTrack.getCurrentScope().getScopeData().tags.privacy === 'public',
      recordOutputs: ({ type }) =>
        type !== 'generateText' && BugTrack.getCurrentScope().getScopeData().tags.privacy === 'public',
    }),
  ],
});
