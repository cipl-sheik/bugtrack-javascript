import * as BugTrack from '@bugtrack/bun';

BugTrack.initWithoutDefaultIntegrations({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  tracesSampleRate: 1.0,
});
