import * as BugTrack from '@bugtrack/browser';
// Must import this like this to ensure the test transformation for CDN bundles works
import { graphqlClientIntegration } from '@bugtrack/browser';

window.BugTrack = BugTrack;

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  integrations: [
    BugTrack.browserTracingIntegration(),
    graphqlClientIntegration({
      endpoints: ['http://bugtrack-test.io/foo', 'http://bugtrack-test.io/graphql'],
    }),
  ],
  tracesSampleRate: 1,
});
