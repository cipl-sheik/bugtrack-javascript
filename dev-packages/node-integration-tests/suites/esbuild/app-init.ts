import * as BugTrack from '@bugtrack/node';

// `BugTrack.init()` synchronously calls `registerDiagnosticsChannelInjection()`, which reaches the
// vendored orchestrion transformer. That chain is split so a bundler can tree-shake it (see
// `makeCjsExportsSplitPlugin` in server-utils' rollup config); this asserts the split degrades to
// "no channel injection" rather than throwing when the bundler drops it.
BugTrack.init({
  dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
  tracesSampleRate: 0,
});

// eslint-disable-next-line no-console
console.log(`BUGTRACK_NODE_INITIALIZED client=${Boolean(BugTrack.getClient())}`);
