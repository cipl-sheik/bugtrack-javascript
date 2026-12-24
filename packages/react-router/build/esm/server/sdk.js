import { _INTERNAL_captureOptionsSetByUser, applySdkMetadata, debug, setTag } from "@bugtrack/core";
import { getDefaultIntegrations, init as init$1 } from "@bugtrack/node";
import { DEBUG_BUILD } from "../common/debug-build.js";
import { lowQualityTransactionsFilterIntegration } from "./integration/lowQualityTransactionsFilterIntegration.js";
import { reactRouterServerIntegration } from "./integration/reactRouterServer.js";
// src/server/sdk.ts
/**
* Returns the default integrations for the React Router SDK.
* @param options The options for the SDK.
*/
function getDefaultReactRouterServerIntegrations(options) {
	return [
		...getDefaultIntegrations(options),
		lowQualityTransactionsFilterIntegration(),
		reactRouterServerIntegration()
	];
}
/**
* Initializes the server side of the React Router SDK
*/
function init(options) {
	const opts = {
		..._INTERNAL_captureOptionsSetByUser(options),
		defaultIntegrations: options.defaultIntegrations ?? getDefaultReactRouterServerIntegrations(options)
	};
	DEBUG_BUILD && debug.log("Initializing SDK...");
	applySdkMetadata(opts, "react-router", ["react-router", "node"]);
	const client = init$1(opts);
	setTag("runtime", "node");
	DEBUG_BUILD && debug.log("SDK successfully initialized");
	return client;
}
export { getDefaultReactRouterServerIntegrations, init };

//# sourceMappingURL=sdk.js.map