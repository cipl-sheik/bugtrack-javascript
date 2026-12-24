// Replaces `--import remix/node-tsx` rather than adding a second flag.
//
// This has to happen here, not in `BugTrack.init()`: the module hook must be in place before
// `@remix-run/fetch-router` and `@remix-run/assets` are imported, and the subscriptions before
// `createRouter()` and `createAssetServer()` run, which is while the app's own modules are still
// being imported.
import { registerDiagnosticsChannelInjection } from '@bugtrack/server-runtime-injection/register';

registerDiagnosticsChannelInjection();

// A failure to load the SDK must not stop the app: this runs before anything of the app has, and an
// uncaught error here means Remix never starts.
try {
  const { instrumentRemixV3, instrumentAssetServer } = await import('@bugtrack/remix/v3');
  instrumentRemixV3();
  instrumentAssetServer();
} catch (error) {
  // oxlint-disable-next-line sdk/no-unsandboxed-console -- runs when the SDK failed to load
  console.warn('[BugTrack] Could not load @bugtrack/remix/v3. The app starts without BugTrack instrumentation.', error);
}

await import('remix/node-tsx');
