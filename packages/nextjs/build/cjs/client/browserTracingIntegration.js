let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_react = require("@bugtrack/react");
const require_appRouterPageloadInstrumentation = require("./routing/appRouterPageloadInstrumentation.js");
const require_nextRoutingInstrumentation = require("./routing/nextRoutingInstrumentation.js");
// src/client/browserTracingIntegration.ts
function _browserTracingIntegration(options = {}) {
	const browserTracingIntegrationInstance = (0, _bugtrack_react.browserTracingIntegration)({
		...options,
		instrumentNavigation: false,
		instrumentPageLoad: false,
		onRequestSpanStart(...args) {
			const [span, { headers }] = args;
			if (headers?.get("next-router-prefetch")) span?.setAttribute("http.request.prefetch", true);
			return options.onRequestSpanStart?.(...args);
		}
	});
	const { instrumentPageLoad = true, instrumentNavigation = true } = options;
	return {
		...browserTracingIntegrationInstance,
		afterAllSetup(client) {
			if ((0, _bugtrack_react.isBotUserAgent)()) return;
			if (instrumentNavigation) require_nextRoutingInstrumentation.nextRouterInstrumentNavigation(client);
			if (instrumentPageLoad) client.on("beforeStartNavigationSpan", require_appRouterPageloadInstrumentation.settlePendingPageloadWait);
			browserTracingIntegrationInstance.afterAllSetup(client);
			if (instrumentPageLoad) require_nextRoutingInstrumentation.nextRouterInstrumentPageLoad(client);
		}
	};
}
/**
* Traces pageloads and navigations in Next.js apps (App Router and Pages Router), with spans named after the route.
*/
const browserTracingIntegration = (0, _bugtrack_core.defineIntegration)(_browserTracingIntegration);
exports.browserTracingIntegration = browserTracingIntegration;

//# sourceMappingURL=browserTracingIntegration.js.map