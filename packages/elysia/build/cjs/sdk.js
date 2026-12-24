const require_runtime = require("./_virtual/_rolldown/runtime.js");
let node_os = require("node:os");
let _bugtrack_bun = require("@bugtrack/bun");
let _bugtrack_core = require("@bugtrack/core");
node_os = require_runtime.__toESM(node_os);
// src/sdk.ts
/** Get the default integrations for the Elysia SDK. */
function getDefaultIntegrations(_options) {
	return (0, _bugtrack_bun.getDefaultIntegrations)(_options).filter((i) => i.name !== (0, _bugtrack_bun.bunServerIntegration)().name);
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
		...(0, _bugtrack_core._INTERNAL_captureOptionsSetByUser)(userOptions),
		platform: "javascript",
		runtime: getRuntime(),
		serverName: userOptions.serverName || global.process.env.BUGTRACK_NAME || node_os.hostname()
	};
	(0, _bugtrack_core.applySdkMetadata)(options, "elysia", ["elysia", options.runtime.name]);
	options.transport = options.transport || (options.runtime.name === "bun" ? _bugtrack_bun.makeFetchTransport : _bugtrack_bun.makeNodeTransport);
	if (options.defaultIntegrations === void 0) options.defaultIntegrations = getDefaultIntegrations(options);
	return (0, _bugtrack_bun.init)(options);
}
exports.getDefaultIntegrations = getDefaultIntegrations;
exports.init = init;

//# sourceMappingURL=sdk.js.map