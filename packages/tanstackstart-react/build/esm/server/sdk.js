import { _INTERNAL_captureOptionsSetByUser, applySdkMetadata, consoleSandbox, debug, getClient } from "@bugtrack/core";
import { getDefaultIntegrations, init as init$1 } from "@bugtrack/node";
import { instrumentTunnelServers } from "@bugtrack/server-utils";
// src/server/sdk.ts
/**
* Initializes the server side of the TanStack Start React SDK
*/
function init(options) {
	if (process.env.TSS_PRERENDERING === "true") {
		debug.log("Detected a TanStack Start prerender build. Skipping BugTrack server initialization.");
		return;
	}
	const activeClient = getClient();
	if (activeClient) {
		consoleSandbox(() => {
			console.log("[BugTrack] The BugTrack server SDK is already initialized, skipping a second initialization. With Nitro, the server build loads `instrument.server` when the server starts, so a `node --import` preload of it or an import of it in the server entry is no longer needed and can be removed.");
		});
		return activeClient;
	}
	const bugtrackOptions = {
		defaultIntegrations: [...getDefaultIntegrations(options)],
		..._INTERNAL_captureOptionsSetByUser(options)
	};
	applySdkMetadata(bugtrackOptions, "tanstackstart-react", ["tanstackstart-react", "node"]);
	bugtrackOptions.ignoreSpans = [
		...bugtrackOptions.ignoreSpans || [],
		/\/node_modules\//,
		/\/@id\//,
		/\/@react-refresh/,
		/\/@vite\//
	];
	const client = init$1(bugtrackOptions);
	instrumentTunnelServers();
	return client;
}
export { init };

//# sourceMappingURL=sdk.js.map