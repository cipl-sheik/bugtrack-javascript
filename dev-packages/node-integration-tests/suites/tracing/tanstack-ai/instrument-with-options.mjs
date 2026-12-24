import * as BugTrack from '@bugtrack/node';
import { loggingTransport } from '@bugtrack-internal/node-integration-tests';

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  release: '1.0',
  tracesSampleRate: 1.0,
  transport: loggingTransport,
  integrations: [
    BugTrack.tanstackAIIntegration({
      recordInputs: ({ threadId }) => threadId === 'thread-plain',
      recordOutputs: false,
      onSpanStart: (span, { threadId }) => {
        span.setAttribute('test.start', threadId);
      },
      onSpanEnd: (span, _call, { error }) => {
        span.setAttribute('test.end', error ? 'error' : 'ok');
      },
    }),
  ],
});
