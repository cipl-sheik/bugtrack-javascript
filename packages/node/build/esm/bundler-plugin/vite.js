import { createBugTrackBuildPluginManager } from "@bugtrack/bundler-plugins/core";
import { createTransformPlugin, createVoidMiddlewareRule } from "@bugtrack/bundler-plugins/rewriter";
import { bugtrackVitePlugin as bugtrackVitePlugin$1 } from "@bugtrack/bundler-plugins/vite";
import { bugtrackOrchestrionPlugin } from "@bugtrack/server-utils/orchestrion/vite";
import { bugtrackNitroVitePlugins } from "@bugtrack/server-utils/nitro/vite";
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
		...bugtrackVitePlugin$1(options),
		bugtrackOrchestrionPlugin(options),
		createTransformPlugin("vite", [createVoidMiddlewareRule("@bugtrack/node")]),
		...bugtrackNitroVitePlugins(getNitroOptions(options), options?.disable ? void 0 : createBugTrackBuildPluginManager)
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
export { bugtrackVitePlugin };

//# sourceMappingURL=vite.js.map