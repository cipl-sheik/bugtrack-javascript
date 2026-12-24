import { bugtrackRollupPlugin as bugtrackRollupPlugin$1 } from "@bugtrack/bundler-plugins/rollup";
import { bugtrackOrchestrionPlugin } from "@bugtrack/server-utils/orchestrion/rollup";
// src/bundler-plugin/rollup.ts
/**
* Rollup plugin that bundles the BugTrack Rollup bundler plugin (source maps,
* release injection, bundle size optimizations, …) together with the
* code transformer (build-time `diagnostics_channel` instrumentation
* for Node libraries).
*
* It is a drop-in replacement for `@bugtrack/bundler-plugins/rollup` and accepts
* the same options.
* @example
* ```ts
* // rollup.config.js
* import { bugtrackRollupPlugin } from '@bugtrack/node/rollup';
* export default { plugins: [bugtrackRollupPlugin({ org: '…', project: '…' })] };
* ```
*/
function bugtrackRollupPlugin(options) {
	return [...bugtrackRollupPlugin$1(options), bugtrackOrchestrionPlugin(options)];
}
export { bugtrackRollupPlugin };

//# sourceMappingURL=rollup.js.map