import * as BugTrack from '@bugtrack/node';
import { loggingTransport, FLAG_BUFFER_SIZE } from '@bugtrack-internal/node-integration-tests';

BugTrack.init({
  traceLifecycle: 'static',
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  transport: loggingTransport,
  integrations: [BugTrack.featureFlagsIntegration()],
});

const flagsIntegration = BugTrack.getClient()?.getIntegrationByName<BugTrack.FeatureFlagsIntegration>('FeatureFlags');
for (let i = 1; i <= FLAG_BUFFER_SIZE; i++) {
  flagsIntegration?.addFeatureFlag(`feat${i}`, false);
}
flagsIntegration?.addFeatureFlag(`feat${FLAG_BUFFER_SIZE + 1}`, true); // eviction
flagsIntegration?.addFeatureFlag('feat3', true); // update

throw new Error('Test error');
