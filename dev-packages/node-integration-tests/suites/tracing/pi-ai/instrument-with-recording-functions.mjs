import * as BugTrack from '@bugtrack/node';
import { loggingTransport } from '@bugtrack-internal/node-integration-tests';

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  release: '1.0',
  tracesSampleRate: 1.0,
  transport: loggingTransport,
  integrations: [
    BugTrack.piAiIntegration({
      recordInputs: ({ context }) => context?.messages?.[0]?.content === 'public',
      recordOutputs: () => BugTrack.getCurrentScope().getScopeData().tags.privacy === 'public',
    }),
  ],
});
