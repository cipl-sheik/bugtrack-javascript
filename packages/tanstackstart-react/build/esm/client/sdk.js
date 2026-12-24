import { _INTERNAL_captureOptionsSetByUser, applySdkMetadata } from "@bugtrack/core";
import { getDefaultIntegrations, init as init$1 } from "@bugtrack/react";
import { applyTunnelRouteOption } from "./tunnelRoute.js";
// src/client/sdk.ts
/**
* Initializes the TanStack Start React SDK
*
* @param options Configuration options for the SDK.
*/
function init(options) {
	const bugtrackOptions = {
		defaultIntegrations: [...getDefaultIntegrations(options)],
		..._INTERNAL_captureOptionsSetByUser(options)
	};
	applyTunnelRouteOption(bugtrackOptions);
	applySdkMetadata(bugtrackOptions, "tanstackstart-react", ["tanstackstart-react", "react"]);
	bugtrackOptions.ignoreSpans = [
		...bugtrackOptions.ignoreSpans || [],
		/\/node_modules\//,
		/\/favicon\.ico/,
		/\/@id\//,
		/\/@react-refresh/,
		/\/@tanstack-start\//,
		/\/@fs\//,
		/\/@vite\//
	];
	return init$1(bugtrackOptions);
}
export { init };

//# sourceMappingURL=sdk.js.map