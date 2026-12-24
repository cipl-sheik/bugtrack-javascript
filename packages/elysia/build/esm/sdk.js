import * as os from "node:os";
import { bunServerIntegration, getDefaultIntegrations as getDefaultIntegrations$1, init as init$1, makeFetchTransport, makeNodeTransport } from "@bugtrack/bun";
import { _INTERNAL_captureOptionsSetByUser, applySdkMetadata } from "@bugtrack/core";
// src/sdk.ts
/** Get the default integrations for the Elysia SDK. */
function getDefaultIntegrations(_options) {
	return getDefaultIntegrations$1(_options).filter((i) => i.name !== bunServerIntegration().name);
}
/**
* Get the runtime name and version.
*/
function getRuntime() {
	if (typeof Bun !== "undefined") return {
		name: "bun",
		version: Bun.version
	};
	return {
		name: "node",
		version: process.version
	};
}
/**
* Initializes the BugTrack Elysia SDK.
*
* @example
* ```javascript
* import * as BugTrack from '@bugtrack/elysia';
*
* BugTrack.init({
*   dsn: '__DSN__',
*   tracesSampleRate: 1.0,
* });
* ```
*/
function init(userOptions = {}) {
	const options = {
		..._INTERNAL_captureOptionsSetByUser(userOptions),
		platform: "javascript",
		runtime: getRuntime(),
		serverName: userOptions.serverName || global.process.env.BUGTRACK_NAME || os.hostname()
	};
	applySdkMetadata(options, "elysia", ["elysia", options.runtime.name]);
	options.transport = options.transport || (options.runtime.name === "bun" ? makeFetchTransport : makeNodeTransport);
	if (options.defaultIntegrations === void 0) options.defaultIntegrations = getDefaultIntegrations(options);
	return init$1(options);
}
export { getDefaultIntegrations, init };

//# sourceMappingURL=sdk.js.map