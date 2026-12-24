Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
let _bugtrack_bundler_plugins_core = require("@bugtrack/bundler-plugins/core");
let _bugtrack_bundler_plugins_rewriter = require("@bugtrack/bundler-plugins/rewriter");
let _bugtrack_server_utils_orchestrion_vite = require("@bugtrack/server-utils/orchestrion/vite");
const require_autoInstrument = require("./autoInstrument.js");
const require_mastraObservability = require("./mastraObservability.js");
// src/vite/index.ts
/**
* BugTrack Vite plugin for Cloudflare Workers.
*
* Add this plugin to your Vite configuration to enable additional BugTrack
* instrumentation for Cloudflare Workers built with Vite.
*
* By default, the plugin
* - build-time instruments supported dependencies (such as database clients) so
*   they are traced without changing your application code — opt out with
*   `buildTimeInstrumentation: false`, and
* - wraps your Worker entry (and any Durable Object, Workflow or
*   WorkerEntrypoint class in your `cloudflare.config.ts` or wrangler config) with the matching BugTrack
*   helper — opt out with `autoInstrument: false` and call
*   `BugTrack.withBugTrack()` yourself. WorkerEntrypoint classes that another Vite
*   plugin adds to the Worker's exports, such as the Workers Cache entrypoints
*   of vinext, are wrapped as well.
*
* @example
* ```ts
* // vite.config.ts
* import { cloudflare } from '@cloudflare/vite-plugin';
* import { bugtrackCloudflareVitePlugin } from '@bugtrack/cloudflare/vite';
* import { defineConfig } from 'vite';
*
* export default defineConfig({
*   plugins: [cloudflare(), bugtrackCloudflareVitePlugin()],
* });
* ```
*/
function bugtrackCloudflareVitePlugin(options = {}) {
	if (options.autoInstrument !== void 0 && options.autoInstrumentation !== void 0) (0, _bugtrack_bundler_plugins_core.warnOnIgnoredAutoInstrumentOption)("autoInstrumentation", "autoInstrument.worker");
	const autoInstrument = options.autoInstrument === void 0 ? { worker: options.autoInstrumentation ?? true } : (0, _bugtrack_bundler_plugins_core.resolveAutoInstrument)(options.autoInstrument, { worker: true });
	return [
		(0, _bugtrack_server_utils_orchestrion_vite.bugtrackOrchestrionPlugin)({
			buildTimeInstrumentation: options.buildTimeInstrumentation,
			dcModule: "@bugtrack/cloudflare/orchestrion-diagnostics-channel",
			transformOptimizedDeps: true,
			selfProvidedModules: ["@flue/runtime"]
		}),
		require_mastraObservability.bugtrackMastraObservabilityProviderPlugin(),
		(0, _bugtrack_bundler_plugins_rewriter.createTransformPlugin)("vite", [(0, _bugtrack_bundler_plugins_rewriter.createVoidMiddlewareRule)("@bugtrack/cloudflare")]),
		...autoInstrument.worker ? [require_autoInstrument.bugtrackCloudflareAutoInstrumentPlugin({ wranglerConfigPath: options.wranglerConfigPath })] : []
	];
}
exports.bugtrackCloudflareVitePlugin = bugtrackCloudflareVitePlugin;

//# sourceMappingURL=index.js.map