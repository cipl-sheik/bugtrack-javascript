import { bugtrackBunPlugin as bugtrackBunPlugin$1 } from "@bugtrack/bundler-plugins/bun";
import { bugtrackOrchestrionPlugin } from "@bugtrack/server-utils/orchestrion/bun";
// src/plugin.ts
/**
* BugTrack plugin for Bun's bundler (`bun build`).
*
* Usage:
*
* ```ts
* import { bugtrackBunPlugin } from '@bugtrack/bun/plugin';
* await Bun.build({
*   entrypoints: ['./app.ts'],
*   outdir: './dist',
*   sourcemap: 'external',
*   plugins: [bugtrackBunPlugin({ org: '…', project: '…', authToken: process.env.BUGTRACK_AUTH_TOKEN })],
* });
* ```
*
* For `bun run` on Bun 1.5 or later, preload `@bugtrack/bun/import` instead.
*
* @module
*/
/**
* Bun plugin that combines the BugTrack bundler plugin (source maps, release
* injection, …) with the code transformer (build-time `diagnostics_channel`
* instrumentation for server libraries).
*/
function bugtrackBunPlugin(options) {
	const bundlerPlugin = bugtrackBunPlugin$1(options);
	const orchestrionPlugin = bugtrackOrchestrionPlugin(options);
	return {
		name: "bugtrack-bun",
		setup(build) {
			bundlerPlugin.setup(build);
			orchestrionPlugin.setup(build);
		}
	};
}
export { bugtrackBunPlugin };

//# sourceMappingURL=plugin.js.map