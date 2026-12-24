const require_runtime = require("./_virtual/_rolldown/runtime.js");
let _bugtrack_core_server = require("@bugtrack/core/server");
let _bugtrack_core = require("@bugtrack/core");
let os = require("os");
os = require_runtime.__toESM(os);
// src/client.ts
/**
* @deprecated This client is no longer used in v9.
*/
var BunClient = class extends _bugtrack_core_server.ServerRuntimeClient {
	/**
	* Creates a new Bun SDK instance.
	* @param options Configuration options for this SDK.
	*/
	constructor(options) {
		(0, _bugtrack_core.applySdkMetadata)(options, "bun");
		const clientOptions = {
			...options,
			platform: "javascript",
			runtime: {
				name: "bun",
				version: Bun.version
			},
			serverName: options.serverName || global.process.env.BUGTRACK_NAME || os.hostname()
		};
		super(clientOptions);
	}
};
exports.BunClient = BunClient;

//# sourceMappingURL=client.js.map