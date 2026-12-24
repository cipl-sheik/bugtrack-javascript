import * as BugTrack from '@bugtrack/aws-serverless';
import { loggingTransport } from '@bugtrack-internal/node-integration-tests';

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  release: '1.0',
  tracesSampleRate: 1.0,
  integrations: [
    BugTrack.awsIntegration({
      recordInputs: ({ input }) => input.requestMetadata?.privacy === 'public',
      recordOutputs: () => BugTrack.getCurrentScope().getScopeData().tags.privacy === 'public',
    }),
  ],
  transport: loggingTransport,
});
