Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
let _bugtrack_bundler_plugins_esbuild = require("@bugtrack/bundler-plugins/esbuild");
let _bugtrack_server_utils_orchestrion_esbuild = require("@bugtrack/server-utils/orchestrion/esbuild");
// src/bundler-plugin/esbuild.ts
/**
* esbuild plugin that bundles the BugTrack esbuild bundler plugin (source maps,
* release injection, …) together with the code transformer
* (build-time `diagnostics_channel` instrumentation for Node libraries).
*
* It is a drop-in replacement for `@bugtrack/bundler-plugins/esbuild` and accepts
* the same options.
* @example
* ```ts
* // build.mjs
* import { bugtrackEsbuildPlugin } from '@bugtrack/node/esbuild';
* await esbuild.build({ plugins: [bugtrackEsbuildPlugin({ org: '…', project: '…' })] });
* ```
*/
function bugtrackEsbuildPlugin(options) {
	const bundlerPlugin = (0, _bugtrack_bundler_plugins_esbuild.bugtrackEsbuildPlugin)(options);
	const orchestrionPlugin = (0, _bugtrack_server_utils_orchestrion_esbuild.bugtrackOrchestrionPlugin)(options);
	return {
		name: "bugtrack-node-esbuild",
		async setup(build) {
			await bundlerPlugin.setup(build);
			await orchestrionPlugin.setup(build);
		}
	};
}
exports.bugtrackEsbuildPlugin = bugtrackEsbuildPlugin;

//# sourceMappingURL=esbuild.js.map