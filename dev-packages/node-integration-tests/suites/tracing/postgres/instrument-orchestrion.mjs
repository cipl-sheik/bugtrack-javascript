// Channel-based (orchestrion diagnostics-channel) instrumentation is the default. Because this file
// is loaded (via `--import`) before the scenario imports `pg`, `BugTrack.init()` synchronously
// installs the channel-injection hooks.
import * as BugTrack from '@bugtrack/node';
import { loggingTransport } from '@bugtrack-internal/node-integration-tests';

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  release: '1.0',
  tracesSampleRate: 1.0,
  transport: loggingTransport,
});
