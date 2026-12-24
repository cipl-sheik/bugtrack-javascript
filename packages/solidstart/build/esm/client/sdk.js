import { _INTERNAL_captureOptionsSetByUser, applySdkMetadata } from "@bugtrack/core";
import { applyTunnelBasePath } from "../common/tunnel.js";
import { browserTracingIntegration, getDefaultIntegrations as getDefaultIntegrations$1, init as init$1 } from "@bugtrack/solid";
// src/client/sdk.ts
/**
* Initializes the client side of the Solid Start SDK.
*/
function init(options) {
	const opts = {
		defaultIntegrations: getDefaultIntegrations(options),
		..._INTERNAL_captureOptionsSetByUser(options)
	};
	applyTunnelBasePath(opts);
	applySdkMetadata(opts, "solidstart", ["solidstart", "solid"]);
	return init$1(opts);
}
function getDefaultIntegrations(options) {
	const integrations = getDefaultIntegrations$1(options);
	if (typeof __BUGTRACK_TRACING__ === "undefined" || __BUGTRACK_TRACING__) integrations.push(browserTracingIntegration());
	return integrations;
}
export { init };

//# sourceMappingURL=sdk.js.map