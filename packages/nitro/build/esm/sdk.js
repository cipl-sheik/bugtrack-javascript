import { _INTERNAL_captureOptionsSetByUser, applySdkMetadata } from "@bugtrack/core";
import { getDefaultIntegrations as getDefaultIntegrations$1, httpIntegration, init as init$1, nitroIntegration } from "@bugtrack/node";
import { isNitroDevServer } from "./devServer.js";
// src/sdk.ts
/**
* Initializes the Nitro SDK
*/
function init(options = {}) {
	const opts = { ..._INTERNAL_captureOptionsSetByUser(options) };
	if (opts.defaultIntegrations === void 0) opts.defaultIntegrations = getDefaultIntegrations(opts);
	applySdkMetadata(opts, "nitro", ["nitro", "node"]);
	return init$1(opts);
}
/**
*  Get the default integrations for the Nitro SDK.
*
*  @returns The default integrations for the Nitro SDK.
*/
function getDefaultIntegrations(options) {
	const replaced = ["Http", ...options.enableNitroErrorHandler === false ? ["Nitro"] : []];
	return [
		...getDefaultIntegrations$1(options).filter((integration) => !replaced.includes(integration.name)),
		httpIntegration({ ignoreIncomingRequests: isNitroDevServer }),
		...options.enableNitroErrorHandler === false ? [nitroIntegration({ shouldHandleError: false })] : []
	];
}
export { getDefaultIntegrations, init };

//# sourceMappingURL=sdk.js.map