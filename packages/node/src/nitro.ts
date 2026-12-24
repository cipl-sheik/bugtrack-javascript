import { createBugTrackBuildPluginManager } from '@bugtrack/bundler-plugins/core';
import { createBugTrackNitroModule } from '@bugtrack/server-utils/nitro';
import type { BugTrackNitroModule, BugTrackNitroOptions } from '@bugtrack/server-utils/nitro';

export type { BugTrackNitroModule, BugTrackNitroOptions };

/**
 * Nitro module that sets up BugTrack for a Nitro app on Node.js. It imports `bugtrack.server.config.ts` before the
 * app's other plugins, captures the errors of the app and its tasks, turns on Nitro's tracing channels, adds
 * the build-time instrumentation of server-side dependencies, and uploads the server source maps.
 *
 * @example
 * ```ts
 * // nitro.config.ts
 * import { bugtrackNitro } from '@bugtrack/node/nitro';
 * export default defineNitroConfig({ modules: [bugtrackNitro({ org: '__ORG__', project: '__PROJECT__' })] });
 *
 * // bugtrack.server.config.ts
 * import * as BugTrack from '@bugtrack/node';
 * BugTrack.init({ dsn: '__DSN__', tracesSampleRate: 1 });
 * ```
 */
export function bugtrackNitro(options: BugTrackNitroOptions = {}): BugTrackNitroModule {
  return createBugTrackNitroModule(options, { createBuildPluginManager: createBugTrackBuildPluginManager });
}
