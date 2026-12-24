import * as BugTrack from '@bugtrack/node';
import { loggingTransport } from '@bugtrack-internal/node-integration-tests';

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  tracesSampleRate: 1.0,
  transport: loggingTransport,
});

BugTrack.withIsolationScope(isolationScope => {
  isolationScope.setContext('response', { status_code: 200 });
  isolationScope.setContext('cloud_resource', { 'cloud.provider': 'aws', 'cloud.region': 'us-east-1' });
  isolationScope.setContext('profile', { profile_id: 'abc123' });
  isolationScope.setContext('react', { version: '18.2.0' });

  BugTrack.startSpan({ name: 'test-span' }, () => {
    // noop
  });
});
