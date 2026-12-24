import * as BugTrack from '@bugtrack/node';
import { loggingTransport } from '@bugtrack-internal/node-integration-tests';

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  release: '1.0',
  tracesSampleRate: 1.0,
  transport: loggingTransport,
  integrations: [
    BugTrack.vercelAIIntegration({
      onSpanStart: (span, { type }) => {
        span.setAttribute('test.start', [type, BugTrack.getCurrentScope().getScopeData().tags.privacy].join(':'));
      },
      onSpanEnd: (span, _call, { response }) => {
        const totalTokens = BugTrack.spanToJSON(span).attributes['gen_ai.usage.total_tokens'];
        span.setAttribute('test.end', [totalTokens, response ? 'response' : 'no response'].join(':'));
      },
    }),
  ],
});
