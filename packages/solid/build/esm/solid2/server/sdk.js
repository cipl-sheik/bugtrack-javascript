import { applySdkMetadata } from "@bugtrack/core";
import { addServerTimingTraceHeader, getDefaultIntegrations as getDefaultIntegrations$1, init as init$1 } from "@bugtrack/node";
import { solidServerErrorsIntegration } from "./errors.js";
import { solidServerObserveIntegration } from "./observe.js";
import { solidServerTracePropagationIntegration } from "./tracePropagation.js";
// src/solid2/server/sdk.ts
/**
* Initializes the server side of the Solid SDK for Solid 2.
*/
function init(options) {
	const opts = {
		defaultIntegrations: getDefaultIntegrations(options),
		...options
	};
	applySdkMetadata(opts, "solid", ["solid", "node"]);
	const client = init$1(opts);
	if (client) addServerTimingTraceHeader(client);
	return client;
}
function getDefaultIntegrations(options) {
	return [
		...getDefaultIntegrations$1(options),
		solidServerErrorsIntegration(),
		solidServerTracePropagationIntegration(),
		solidServerObserveIntegration()
	];
}
export { getDefaultIntegrations, init };

//# sourceMappingURL=sdk.js.map