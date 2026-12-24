import { init as init$1 } from "@bugtrack/browser";
import { GLOBAL_OBJ, _INTERNAL_captureOptionsSetByUser, applyBrowserTunnelDefaults, applySdkMetadata, consoleSandbox, setTag } from "@bugtrack/core";
// src/client/sdk.ts
const BROWSER_TRACING_INTEGRATION_ID = "BrowserTracing";
const GLOBAL_OBJ_WITH_ROUTER_CONTEXT = GLOBAL_OBJ;
/**
* Initializes the client side of the React Router SDK.
*/
function init(userOptions) {
	const options = _INTERNAL_captureOptionsSetByUser(userOptions);
	if (options.integrations && Array.isArray(options.integrations)) {
		if (options.integrations.some((integration) => integration.name === BROWSER_TRACING_INTEGRATION_ID)) consoleSandbox(() => {
			console.warn("browserTracingIntegration is not fully compatible with @bugtrack/react-router. Please use reactRouterTracingIntegration instead.");
		});
	}
	options.tunnel = applyBrowserTunnelDefaults(options.tunnel, { basePath: GLOBAL_OBJ_WITH_ROUTER_CONTEXT.__reactRouterContext?.basename });
	applySdkMetadata(options, "react-router", ["react-router", "browser"]);
	const client = init$1(options);
	setTag("runtime", "browser");
	return client;
}
export { init };

//# sourceMappingURL=sdk.js.map