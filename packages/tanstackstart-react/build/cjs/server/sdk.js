let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_node = require("@bugtrack/node");
let _bugtrack_server_utils = require("@bugtrack/server-utils");
// src/server/sdk.ts
/**
* Initializes the server side of the TanStack Start React SDK
*/
function init(options) {
	if (process.env.TSS_PRERENDERING === "true") {
		_bugtrack_core.debug.log("Detected a TanStack Start prerender build. Skipping BugTrack server initialization.");
		return;
	}
	const activeClient = (0, _bugtrack_core.getClient)();
	if (activeClient) {
		(0, _bugtrack_core.consoleSandbox)(() => {
			console.log("[BugTrack] The BugTrack server SDK is already initialized, skipping a second initialization. With Nitro, the server build loads `instrument.server` when the server starts, so a `node --import` preload of it or an import of it in the server entry is no longer needed and can be removed.");
		});
		return activeClient;
	}
	const bugtrackOptions = {
		defaultIntegrations: [...(0, _bugtrack_node.getDefaultIntegrations)(options)],
		...(0, _bugtrack_core._INTERNAL_captureOptionsSetByUser)(options)
	};
	(0, _bugtrack_core.applySdkMetadata)(bugtrackOptions, "tanstackstart-react", ["tanstackstart-react", "node"]);
	bugtrackOptions.ignoreSpans = [
		...bugtrackOptions.ignoreSpans || [],
		/\/node_modules\//,
		/\/@id\//,
		/\/@react-refresh/,
		/\/@vite\//
	];
	const client = (0, _bugtrack_node.init)(bugtrackOptions);
	(0, _bugtrack_server_utils.instrumentTunnelServers)();
	return client;
}
exports.init = init;

//# sourceMappingURL=sdk.js.map