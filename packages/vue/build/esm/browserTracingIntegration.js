import { browserTracingIntegration as browserTracingIntegration$1, startBrowserTracingNavigationSpan } from "@bugtrack/browser";
import { defineIntegration } from "@bugtrack/core";
import { instrumentVueRouter } from "./router.js";
// src/browserTracingIntegration.ts
function _browserTracingIntegration(options = {}) {
	if (!options.router) return browserTracingIntegration$1(options);
	const integration = browserTracingIntegration$1({
		...options,
		instrumentNavigation: false
	});
	const { router, instrumentNavigation = true, instrumentPageLoad = true, routeLabel = "name" } = options;
	return {
		...integration,
		afterAllSetup(client) {
			integration.afterAllSetup(client);
			const startNavigationSpan = (options, destinationUrl) => {
				startBrowserTracingNavigationSpan(client, options, { url: destinationUrl });
			};
			instrumentVueRouter(router, {
				routeLabel,
				instrumentNavigation,
				instrumentPageLoad
			}, startNavigationSpan);
		}
	};
}
/**
* Traces pageloads and navigations in Vue apps. Pass your Vue Router instance as `router` to name spans after
* routes.
*/
const browserTracingIntegration = defineIntegration(_browserTracingIntegration);
export { browserTracingIntegration };

//# sourceMappingURL=browserTracingIntegration.js.map