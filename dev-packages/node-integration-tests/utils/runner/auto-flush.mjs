// Injected via `--import` by the runner for ESM scenarios. See
// `auto-flush.cjs` for the rationale — this is the ESM-loader counterpart so
// the SDK instance we flush is the same one the scenario's `import` resolves.
import * as BugTrack from '@bugtrack/node';

process.once('beforeExit', () => {
  BugTrack.flush(2000).catch(() => {});
});
