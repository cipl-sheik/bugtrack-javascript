import * as BugTrack from '@bugtrack/node';
import { loggingTransport } from '@bugtrack-internal/node-integration-tests';

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  release: '1.0',
  tracesSampleRate: 1.0,
  transport: loggingTransport,
  integrations: [
    BugTrack.mastraIntegration({
      onSpanStart: (span, { span: mastraSpan }) => {
        span.setAttribute('test.start', mastraSpan.type);
      },
      onSpanEnd: (span, _call, { response }) => {
        span.setAttribute('test.end', response?.output !== undefined);
      },
    }),
  ],
});
