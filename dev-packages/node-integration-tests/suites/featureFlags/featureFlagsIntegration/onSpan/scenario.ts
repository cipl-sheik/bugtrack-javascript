import * as BugTrack from '@bugtrack/node';
import { loggingTransport, MAX_FLAGS_PER_SPAN } from '@bugtrack-internal/node-integration-tests';

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  tracesSampleRate: 1.0,
  transport: loggingTransport,
  integrations: [BugTrack.featureFlagsIntegration()],
});

const flagsIntegration = BugTrack.getClient()?.getIntegrationByName<BugTrack.FeatureFlagsIntegration>('FeatureFlags');

BugTrack.startSpan({ name: 'test-root-span' }, () => {
  BugTrack.startSpan({ name: 'test-span' }, () => {
    BugTrack.startSpan({ name: 'test-nested-span' }, () => {
      for (let i = 1; i <= MAX_FLAGS_PER_SPAN; i++) {
        flagsIntegration?.addFeatureFlag(`feat${i}`, false);
      }
      flagsIntegration?.addFeatureFlag(`feat${MAX_FLAGS_PER_SPAN + 1}`, true); // dropped flag
      flagsIntegration?.addFeatureFlag('feat3', true); // update
    });
  });
});
