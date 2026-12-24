import { bugtrackEsbuildPlugin as bugtrackEsbuildPlugin$1 } from "@bugtrack/bundler-plugins/esbuild";
import { bugtrackOrchestrionPlugin } from "@bugtrack/server-utils/orchestrion/esbuild";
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
	const bundlerPlugin = bugtrackEsbuildPlugin$1(options);
	const orchestrionPlugin = bugtrackOrchestrionPlugin(options);
	return {
		name: "bugtrack-node-esbuild",
		async setup(build) {
			await bundlerPlugin.setup(build);
			await orchestrionPlugin.setup(build);
		}
	};
}
export { bugtrackEsbuildPlugin };

//# sourceMappingURL=esbuild.js.map