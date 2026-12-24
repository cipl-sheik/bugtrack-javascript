Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
let _bugtrack_bundler_plugins_core = require("@bugtrack/bundler-plugins/core");
let _bugtrack_bundler_plugins_rewriter = require("@bugtrack/bundler-plugins/rewriter");
let _bugtrack_bundler_plugins_vite = require("@bugtrack/bundler-plugins/vite");
let _bugtrack_server_utils_orchestrion_vite = require("@bugtrack/server-utils/orchestrion/vite");
let _bugtrack_server_utils_nitro_vite = require("@bugtrack/server-utils/nitro/vite");
// src/bundler-plugin/vite.ts
/**
* Vite plugin that bundles the BugTrack Vite bundler plugin (source maps, release
* injection, bundle size optimizations, …) together with the code
* transformer (build-time `diagnostics_channel` instrumentation for Node
* libraries).
*
* It is a drop-in replacement for `@bugtrack/bundler-plugins/vite` and accepts the
* same options.
*
* In a Nitro app (`nitro/vite`), it also sets up BugTrack on the Nitro server, so the app needs no `bugtrackNitro()`
* module in its Nitro config.
*
* @example
* ```ts
* // vite.config.ts
* import { bugtrackVitePlugin } from '@bugtrack/node/vite';
* export default { plugins: [bugtrackVitePlugin({ org: '…', project: '…' })] };
* ```
*/
function bugtrackVitePlugin(options) {
	return [
		...(0, _bugtrack_bundler_plugins_vite.bugtrackVitePlugin)(options),
		(0, _bugtrack_server_utils_orchestrion_vite.bugtrackOrchestrionPlugin)(options),
		(0, _bugtrack_bundler_plugins_rewriter.createTransformPlugin)("vite", [(0, _bugtrack_bundler_plugins_rewriter.createVoidMiddlewareRule)("@bugtrack/node")]),
		...(0, _bugtrack_server_utils_nitro_vite.bugtrackNitroVitePlugins)(getNitroOptions(options), options?.disable ? void 0 : _bugtrack_bundler_plugins_core.createBugTrackBuildPluginManager)
	];
}
function getNitroOptions(options = {}) {
	const { org, project, authToken, url, headers, telemetry, silent, errorHandler, debug, release, sourcemaps } = options;
	return {
		org,
		project,
		authToken,
		bugtrackUrl: url,
		headers,
		telemetry,
		silent,
		errorHandler,
		debug,
		release,
		sourcemaps,
		serverConfigFile: options.nitro?.serverConfigFile
	};
}
exports.bugtrackVitePlugin = bugtrackVitePlugin;

//# sourceMappingURL=vite.js.map