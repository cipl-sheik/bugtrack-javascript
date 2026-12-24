import { _INTERNAL_captureOptionsSetByUser, applySdkMetadata } from "@bugtrack/core";
import { getDefaultIntegrations as getDefaultIntegrations$1, init as init$1 } from "@bugtrack/node";
import { nestIntegration } from "./integrations/nest.js";
// src/sdk.ts
/**
* Initializes the NestJS SDK
*/
function init(options = {}) {
	const opts = {
		defaultIntegrations: getDefaultIntegrations(options),
		..._INTERNAL_captureOptionsSetByUser(options)
	};
	applySdkMetadata(opts, "nestjs", ["nestjs", "node"]);
	return init$1(opts);
}
/** Get the default integrations for the NestJS SDK. */
function getDefaultIntegrations(options) {
	return [nestIntegration(), ...getDefaultIntegrations$1(options)];
}
export { getDefaultIntegrations, init };

//# sourceMappingURL=sdk.js.map