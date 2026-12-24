let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_svelte = require("@bugtrack/svelte");
let _bugtrack_sveltekit_browser_tracing_variant = require("@bugtrack/sveltekit/browser-tracing-variant");
// src/client/browserTracingIntegration.ts
function _browserTracingIntegration(options = {}) {
	const integration = { ...(0, _bugtrack_svelte.browserTracingIntegration)({
		...options,
		instrumentNavigation: false,
		instrumentPageLoad: false
	}) };
	return {
		...integration,
		afterAllSetup: (client) => {
			integration.afterAllSetup(client);
			(0, _bugtrack_sveltekit_browser_tracing_variant.instrumentSvelteKitTracing)(client, options);
		}
	};
}
/**
* Traces pageloads and navigations in SvelteKit apps, with spans named after the route.
*/
const browserTracingIntegration = (0, _bugtrack_core.defineIntegration)(_browserTracingIntegration);
exports.browserTracingIntegration = browserTracingIntegration;

//# sourceMappingURL=browserTracingIntegration.js.map