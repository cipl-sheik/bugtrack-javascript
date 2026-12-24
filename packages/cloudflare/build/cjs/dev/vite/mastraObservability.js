const require_providedModulePlugin = require("./providedModulePlugin.js");
// src/vite/mastraObservability.ts
/**
* Splices a static `import * as … from '@mastra/observability'` into BugTrack's own Mastra
* integration module and stashes the namespace on the global orchestrion marker.
*
* On Cloudflare the integration cannot `createRequire('@mastra/observability')` to bootstrap
* Mastra's observability pipeline — there is no on-disk `node_modules` in workerd — so without
* this the user has to construct and wire up an `Observability` themselves. If the package is
* absent, the integration keeps its Node `createRequire` fallback and the marker stays empty.
*/
function bugtrackMastraObservabilityProviderPlugin() {
	return require_providedModulePlugin.createProvidedModulePlugin({
		name: "bugtrack-cloudflare-mastra-observability-provider",
		moduleName: "@mastra/observability",
		identifier: "__BUGTRACK_MASTRA_OBSERVABILITY__",
		integrationModule: "mastra"
	});
}
exports.bugtrackMastraObservabilityProviderPlugin = bugtrackMastraObservabilityProviderPlugin;

//# sourceMappingURL=mastraObservability.js.map