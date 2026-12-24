import { ServerRuntimeClient } from "@bugtrack/core/server";
import { applySdkMetadata } from "@bugtrack/core";
import * as os from "os";
// src/client.ts
/**
* @deprecated This client is no longer used in v9.
*/
var BunClient = class extends ServerRuntimeClient {
	/**
	* Creates a new Bun SDK instance.
	* @param options Configuration options for this SDK.
	*/
	constructor(options) {
		applySdkMetadata(options, "bun");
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
export { BunClient };

//# sourceMappingURL=client.js.map