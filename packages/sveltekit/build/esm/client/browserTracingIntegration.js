import { defineIntegration } from "@bugtrack/core";
import { browserTracingIntegration as browserTracingIntegration$1 } from "@bugtrack/svelte";
import { instrumentSvelteKitTracing } from "@bugtrack/sveltekit/browser-tracing-variant";
// src/client/browserTracingIntegration.ts
function _browserTracingIntegration(options = {}) {
	const integration = { ...browserTracingIntegration$1({
		...options,
		instrumentNavigation: false,
		instrumentPageLoad: false
	}) };
	return {
		...integration,
		afterAllSetup: (client) => {
			integration.afterAllSetup(client);
			instrumentSvelteKitTracing(client, options);
		}
	};
}
/**
* Traces pageloads and navigations in SvelteKit apps, with spans named after the route.
*/
const browserTracingIntegration = defineIntegration(_browserTracingIntegration);
export { browserTracingIntegration };

//# sourceMappingURL=browserTracingIntegration.js.map