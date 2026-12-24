import * as BugTrack from '@bugtrack/node';
import { loggingTransport } from '@bugtrack-internal/node-integration-tests';

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  release: '1.0',
  tracesSampleRate: 1.0,
  dataCollection: { genAI: { inputs: false, outputs: false } },
  transport: loggingTransport,
  integrations: [
    BugTrack.openRouterIntegration({
      recordInputs: true,
      recordOutputs: true,
      onSpanStart: (span, { request }) => {
        span.setAttribute('test.start', request?.model ?? 'no model');
      },
      onSpanEnd: (span, _call, { response, error }) => {
        span.setAttribute('test.end', response?.id ?? (error ? 'error' : 'no response'));
      },
    }),
  ],
});
