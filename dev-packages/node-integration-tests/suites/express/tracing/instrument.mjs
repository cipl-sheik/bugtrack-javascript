import * as BugTrack from '@bugtrack/node';
import { loggingTransport } from '@bugtrack-internal/node-integration-tests';

// `@bugtrack/deno` has the same options in `denoHttpIntegration`.
const httpIntegration = BugTrack.httpIntegration ?? BugTrack.denoHttpIntegration;

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  release: '1.0',
  // disable attaching headers to /test/* endpoints
  tracePropagationTargets: [/^(?!.*test).*$/],
  tracesSampleRate: 1.0,
  transport: loggingTransport,
  integrations: [
    httpIntegration({
      ignoreRequestBody: url => {
        if (url.includes('/test-post-ignore-body')) {
          return true;
        }
        return false;
      },
    }),
  ],
});
