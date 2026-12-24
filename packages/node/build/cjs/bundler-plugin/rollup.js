Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
let _bugtrack_bundler_plugins_rollup = require("@bugtrack/bundler-plugins/rollup");
let _bugtrack_server_utils_orchestrion_rollup = require("@bugtrack/server-utils/orchestrion/rollup");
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
	return [...(0, _bugtrack_bundler_plugins_rollup.bugtrackRollupPlugin)(options), (0, _bugtrack_server_utils_orchestrion_rollup.bugtrackOrchestrionPlugin)(options)];
}
exports.bugtrackRollupPlugin = bugtrackRollupPlugin;

//# sourceMappingURL=rollup.js.map