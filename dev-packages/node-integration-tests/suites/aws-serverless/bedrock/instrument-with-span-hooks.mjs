import * as BugTrack from '@bugtrack/aws-serverless';
import { loggingTransport } from '@bugtrack-internal/node-integration-tests';

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  release: '1.0',
  tracesSampleRate: 1.0,
  integrations: [
    BugTrack.awsIntegration({
      onSpanStart: (span, { input }) => {
        span.setAttribute(
          'test.start',
          [input.requestMetadata?.privacy, BugTrack.getCurrentScope().getScopeData().tags.privacy].join(':'),
        );
      },
      onSpanEnd: (span, _call, { response }) => {
        span.setAttribute('test.end', response?.stopReason ?? 'no response');
      },
    }),
  ],
  transport: loggingTransport,
});
