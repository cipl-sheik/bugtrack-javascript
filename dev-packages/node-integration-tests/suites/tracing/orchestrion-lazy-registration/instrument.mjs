import * as BugTrack from '@bugtrack/node';
import { loggingTransport } from '@bugtrack-internal/node-integration-tests';

// `tracesSampleRate: 1.0` turns on span recording, so `init()` registers the
// runtime module hook. The scenario then checks that the channel subscribers
// are NOT wired up until the instrumented module is actually loaded.
BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  release: '1.0',
  tracesSampleRate: 1.0,
  transport: loggingTransport,
});
