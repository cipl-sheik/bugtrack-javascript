import * as BugTrack from '@bugtrack/node';
import { loggingTransport } from '@bugtrack-internal/node-integration-tests';

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  release: '1.0',
  tracesSampleRate: 1.0,
  transport: loggingTransport,
  integrations: [
    BugTrack.piDurableIntegration({
      onSpanStart: (span, call) => {
        span.setAttribute('test.start', call.operation === 'chat' ? 'chat' : call.args.city);
      },
      onSpanEnd: (span, call, { response }) => {
        span.setAttribute('test.end', call.operation === 'chat' ? response?.stopReason : response?.output?.[0]?.text);
      },
    }),
  ],
});
