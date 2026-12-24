import * as BugTrack from '@bugtrack/bun';

BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  tracesSampleRate: 1.0,
  // Bun 1.5 and later inject the channels in `bun run`, unless this is `false`.
  enableRuntimeChannelInjection: false,
});
