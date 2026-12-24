import * as BugTrack from '@bugtrack/node';
import { loggingTransport } from '@bugtrack-internal/node-integration-tests';

const flagsIntegration = BugTrack.featureFlagsIntegration();

BugTrack.init({
  traceLifecycle: 'static',
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  transport: loggingTransport,
  integrations: [flagsIntegration],
});

async function run(): Promise<void> {
  flagsIntegration.addFeatureFlag('shared', true);

  BugTrack.withScope(() => {
    flagsIntegration.addFeatureFlag('forked', true);
    flagsIntegration.addFeatureFlag('shared', false);
    BugTrack.captureException(new Error('Error in forked scope'));
  });

  await BugTrack.flush();

  flagsIntegration.addFeatureFlag('main', true);

  throw new Error('Error in main scope');
}

// eslint-disable-next-line @typescript-eslint/no-floating-promises
run();
