Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
let _bugtrack_bundler_plugins_webpack = require("@bugtrack/bundler-plugins/webpack");
let _bugtrack_server_utils_orchestrion_webpack = require("@bugtrack/server-utils/orchestrion/webpack");
// src/bundler-plugin/webpack.ts
/**
* webpack plugin that bundles the BugTrack webpack bundler plugin (source maps,
* release injection, …) together with the code transformer
* (build-time `diagnostics_channel` instrumentation for Node libraries).
*
* It is a drop-in replacement for `@bugtrack/bundler-plugins/webpack` and accepts
* the same options.
* @example
* ```ts
* // webpack.config.mjs
* import { bugtrackWebpackPlugin } from '@bugtrack/node/webpack';
* export default { plugins: [bugtrackWebpackPlugin({ org: '…', project: '…' })] };
* ```
*/
function bugtrackWebpackPlugin(options) {
	const bundlerPlugin = (0, _bugtrack_bundler_plugins_webpack.bugtrackWebpackPlugin)(options);
	const orchestrionPlugin = (0, _bugtrack_server_utils_orchestrion_webpack.bugtrackOrchestrionWebpackPlugin)(options);
	return { apply(compiler) {
		bundlerPlugin.apply(compiler);
		orchestrionPlugin.apply(compiler);
	} };
}
exports.bugtrackWebpackPlugin = bugtrackWebpackPlugin;

//# sourceMappingURL=webpack.js.map