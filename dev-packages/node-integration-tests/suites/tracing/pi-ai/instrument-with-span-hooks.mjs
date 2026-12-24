import * as BugTrack from '@bugtrack/node';
import { loggingTransport } from '@bugtrack-internal/node-integration-tests';

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  release: '1.0',
  tracesSampleRate: 1.0,
  transport: loggingTransport,
  integrations: [
    BugTrack.piAiIntegration({
      onSpanStart: (span, { context }) => {
        span.setAttribute(
          'test.start',
          [context?.messages?.[0]?.content, BugTrack.getCurrentScope().getScopeData().tags.privacy].join(':'),
        );
      },
      onSpanEnd: (span, _call, { response }) => {
        span.setAttribute('test.end', `${response?.role}:${response?.stopReason}`);
      },
    }),
  ],
});
