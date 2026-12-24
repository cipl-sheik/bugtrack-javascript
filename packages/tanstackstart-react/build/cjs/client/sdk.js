let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_react = require("@bugtrack/react");
const require_tunnelRoute = require("./tunnelRoute.js");
// src/client/sdk.ts
/**
* Initializes the TanStack Start React SDK
*
* @param options Configuration options for the SDK.
*/
function init(options) {
	const bugtrackOptions = {
		defaultIntegrations: [...(0, _bugtrack_react.getDefaultIntegrations)(options)],
		...(0, _bugtrack_core._INTERNAL_captureOptionsSetByUser)(options)
	};
	require_tunnelRoute.applyTunnelRouteOption(bugtrackOptions);
	(0, _bugtrack_core.applySdkMetadata)(bugtrackOptions, "tanstackstart-react", ["tanstackstart-react", "react"]);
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
	return (0, _bugtrack_react.init)(bugtrackOptions);
}
exports.init = init;

//# sourceMappingURL=sdk.js.map