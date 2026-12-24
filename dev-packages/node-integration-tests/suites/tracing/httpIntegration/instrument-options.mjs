import * as BugTrack from '@bugtrack/node';
import { loggingTransport } from '@bugtrack-internal/node-integration-tests';

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  release: '1.0',
  tracesSampleRate: 1.0,
  transport: loggingTransport,

  integrations: [
    BugTrack.httpIntegration({
      onSpanCreated: (span, req, res) => {
        span.setAttribute('onSpanCreated', 'yes');
        span.setAttributes({
          'onSpanCreated.reqUrl': req.url,
          'onSpanCreated.reqMethod': req.method,
          'onSpanCreated.resUrl': res.req.url,
          'onSpanCreated.resMethod': res.req.method,
        });
      },
      onSpanEnd: (span, req, res) => {
        span.setAttributes({
          'onSpanEnd.reqUrl': req.url,
          'onSpanEnd.resStatusCode': res.statusCode,
        });
      },
    }),
  ],
});
