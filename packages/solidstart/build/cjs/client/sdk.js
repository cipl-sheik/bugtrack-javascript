let _bugtrack_core = require("@bugtrack/core");
const require_tunnel = require("../common/tunnel.js");
let _bugtrack_solid = require("@bugtrack/solid");
// src/client/sdk.ts
/**
* Initializes the client side of the Solid Start SDK.
*/
function init(options) {
	const opts = {
		defaultIntegrations: getDefaultIntegrations(options),
		...(0, _bugtrack_core._INTERNAL_captureOptionsSetByUser)(options)
	};
	require_tunnel.applyTunnelBasePath(opts);
	(0, _bugtrack_core.applySdkMetadata)(opts, "solidstart", ["solidstart", "solid"]);
	return (0, _bugtrack_solid.init)(opts);
}
function getDefaultIntegrations(options) {
	const integrations = (0, _bugtrack_solid.getDefaultIntegrations)(options);
	if (typeof __BUGTRACK_TRACING__ === "undefined" || __BUGTRACK_TRACING__) integrations.push((0, _bugtrack_solid.browserTracingIntegration)());
	return integrations;
}
exports.init = init;

//# sourceMappingURL=sdk.js.map