let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_node = require("@bugtrack/node");
const require_debug_build = require("../common/debug-build.js");
const require_lowQualityTransactionsFilterIntegration = require("./integration/lowQualityTransactionsFilterIntegration.js");
const require_reactRouterServer = require("./integration/reactRouterServer.js");
// src/server/sdk.ts
/**
* Returns the default integrations for the React Router SDK.
* @param options The options for the SDK.
*/
function getDefaultReactRouterServerIntegrations(options) {
	return [
		...(0, _bugtrack_node.getDefaultIntegrations)(options),
		require_lowQualityTransactionsFilterIntegration.lowQualityTransactionsFilterIntegration(),
		require_reactRouterServer.reactRouterServerIntegration()
	];
}
/**
* Initializes the server side of the React Router SDK
*/
function init(options) {
	const opts = {
		...(0, _bugtrack_core._INTERNAL_captureOptionsSetByUser)(options),
		defaultIntegrations: options.defaultIntegrations ?? getDefaultReactRouterServerIntegrations(options)
	};
	require_debug_build.DEBUG_BUILD && _bugtrack_core.debug.log("Initializing SDK...");
	(0, _bugtrack_core.applySdkMetadata)(opts, "react-router", ["react-router", "node"]);
	const client = (0, _bugtrack_node.init)(opts);
	(0, _bugtrack_core.setTag)("runtime", "node");
	require_debug_build.DEBUG_BUILD && _bugtrack_core.debug.log("SDK successfully initialized");
	return client;
}
exports.getDefaultReactRouterServerIntegrations = getDefaultReactRouterServerIntegrations;
exports.init = init;

//# sourceMappingURL=sdk.js.map