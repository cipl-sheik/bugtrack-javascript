let _bugtrack_browser = require("@bugtrack/browser");
let _bugtrack_core = require("@bugtrack/core");
// src/client/sdk.ts
const BROWSER_TRACING_INTEGRATION_ID = "BrowserTracing";
const GLOBAL_OBJ_WITH_ROUTER_CONTEXT = _bugtrack_core.GLOBAL_OBJ;
/**
* Initializes the client side of the React Router SDK.
*/
function init(userOptions) {
	const options = (0, _bugtrack_core._INTERNAL_captureOptionsSetByUser)(userOptions);
	if (options.integrations && Array.isArray(options.integrations)) {
		if (options.integrations.some((integration) => integration.name === BROWSER_TRACING_INTEGRATION_ID)) (0, _bugtrack_core.consoleSandbox)(() => {
			console.warn("browserTracingIntegration is not fully compatible with @bugtrack/react-router. Please use reactRouterTracingIntegration instead.");
		});
	}
	options.tunnel = (0, _bugtrack_core.applyBrowserTunnelDefaults)(options.tunnel, { basePath: GLOBAL_OBJ_WITH_ROUTER_CONTEXT.__reactRouterContext?.basename });
	(0, _bugtrack_core.applySdkMetadata)(options, "react-router", ["react-router", "browser"]);
	const client = (0, _bugtrack_browser.init)(options);
	(0, _bugtrack_core.setTag)("runtime", "browser");
	return client;
}
exports.init = init;

//# sourceMappingURL=sdk.js.map