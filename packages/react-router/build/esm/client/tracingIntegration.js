import { browserTracingIntegration } from "@bugtrack/browser";
import { defineIntegration } from "@bugtrack/core";
import { createBugTrackClientInstrumentation } from "./createClientInstrumentation.js";
import { instrumentHydratedRouter } from "./hydratedRouter.js";
// src/client/tracingIntegration.ts
function _reactRouterTracingIntegration(options = {}) {
	const browserTracingIntegrationInstance = browserTracingIntegration({ instrumentNavigation: false });
	const clientInstrumentationInstance = createBugTrackClientInstrumentation(options.instrumentationOptions);
	return {
		...browserTracingIntegrationInstance,
		name: "ReactRouterTracingIntegration",
		afterAllSetup(client) {
			browserTracingIntegrationInstance.afterAllSetup(client);
			instrumentHydratedRouter();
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
const reactRouterTracingIntegration = defineIntegration(_reactRouterTracingIntegration);
export { reactRouterTracingIntegration };

//# sourceMappingURL=tracingIntegration.js.map