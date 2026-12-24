let _bugtrack_browser = require("@bugtrack/browser");
let _bugtrack_core = require("@bugtrack/core");
const require_router = require("./router.js");
// src/browserTracingIntegration.ts
function _browserTracingIntegration(options = {}) {
	if (!options.router) return (0, _bugtrack_browser.browserTracingIntegration)(options);
	const integration = (0, _bugtrack_browser.browserTracingIntegration)({
		...options,
		instrumentNavigation: false
	});
	const { router, instrumentNavigation = true, instrumentPageLoad = true, routeLabel = "name" } = options;
	return {
		...integration,
		afterAllSetup(client) {
			integration.afterAllSetup(client);
			const startNavigationSpan = (options, destinationUrl) => {
				(0, _bugtrack_browser.startBrowserTracingNavigationSpan)(client, options, { url: destinationUrl });
			};
			require_router.instrumentVueRouter(router, {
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
const browserTracingIntegration = (0, _bugtrack_core.defineIntegration)(_browserTracingIntegration);
exports.browserTracingIntegration = browserTracingIntegration;

//# sourceMappingURL=browserTracingIntegration.js.map