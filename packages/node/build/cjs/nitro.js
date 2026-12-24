Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
let _bugtrack_bundler_plugins_core = require("@bugtrack/bundler-plugins/core");
let _bugtrack_server_utils_nitro = require("@bugtrack/server-utils/nitro");
// src/nitro.ts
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
function bugtrackNitro(options = {}) {
	return (0, _bugtrack_server_utils_nitro.createBugTrackNitroModule)(options, { createBuildPluginManager: _bugtrack_bundler_plugins_core.createBugTrackBuildPluginManager });
}
exports.bugtrackNitro = bugtrackNitro;

//# sourceMappingURL=nitro.js.map