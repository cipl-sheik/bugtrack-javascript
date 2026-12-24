let _bugtrack_browser = require("@bugtrack/browser");
let _bugtrack_core = require("@bugtrack/core");
const require_createClientInstrumentation = require("./createClientInstrumentation.js");
const require_hydratedRouter = require("./hydratedRouter.js");
// src/client/tracingIntegration.ts
function _reactRouterTracingIntegration(options = {}) {
	const browserTracingIntegrationInstance = (0, _bugtrack_browser.browserTracingIntegration)({ instrumentNavigation: false });
	const clientInstrumentationInstance = require_createClientInstrumentation.createBugTrackClientInstrumentation(options.instrumentationOptions);
	return {
		...browserTracingIntegrationInstance,
		name: "ReactRouterTracingIntegration",
		afterAllSetup(client) {
			browserTracingIntegrationInstance.afterAllSetup(client);
			require_hydratedRouter.instrumentHydratedRouter();
		},
		get clientInstrumentation() {
			return clientInstrumentationInstance;
		}
	};
}
/**
* Browser tracing integration for React Router (Framework) applications.
* This integration will create navigation spans and enhance transaction names with parameterized routes.
*/
const reactRouterTracingIntegration = (0, _bugtrack_core.defineIntegration)(_reactRouterTracingIntegration);
exports.reactRouterTracingIntegration = reactRouterTracingIntegration;

//# sourceMappingURL=tracingIntegration.js.map