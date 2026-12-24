import { bugtrackWebpackPlugin as bugtrackWebpackPlugin$1 } from "@bugtrack/bundler-plugins/webpack";
import { bugtrackOrchestrionWebpackPlugin } from "@bugtrack/server-utils/orchestrion/webpack";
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
	const bundlerPlugin = bugtrackWebpackPlugin$1(options);
	const orchestrionPlugin = bugtrackOrchestrionWebpackPlugin(options);
	return { apply(compiler) {
		bundlerPlugin.apply(compiler);
		orchestrionPlugin.apply(compiler);
	} };
}
export { bugtrackWebpackPlugin };

//# sourceMappingURL=webpack.js.map