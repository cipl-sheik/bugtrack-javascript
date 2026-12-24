import { defineIntegration } from "@bugtrack/core";
import { browserTracingIntegration as browserTracingIntegration$1, isBotUserAgent } from "@bugtrack/react";
import { settlePendingPageloadWait } from "./routing/appRouterPageloadInstrumentation.js";
import { nextRouterInstrumentNavigation, nextRouterInstrumentPageLoad } from "./routing/nextRoutingInstrumentation.js";
// src/client/browserTracingIntegration.ts
function _browserTracingIntegration(options = {}) {
	const browserTracingIntegrationInstance = browserTracingIntegration$1({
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
			if (isBotUserAgent()) return;
			if (instrumentNavigation) nextRouterInstrumentNavigation(client);
			if (instrumentPageLoad) client.on("beforeStartNavigationSpan", settlePendingPageloadWait);
			browserTracingIntegrationInstance.afterAllSetup(client);
			if (instrumentPageLoad) nextRouterInstrumentPageLoad(client);
		}
	};
}
/**
* Traces pageloads and navigations in Next.js apps (App Router and Pages Router), with spans named after the route.
*/
const browserTracingIntegration = defineIntegration(_browserTracingIntegration);
export { browserTracingIntegration };

//# sourceMappingURL=browserTracingIntegration.js.map