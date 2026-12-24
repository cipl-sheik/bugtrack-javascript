import { getDefaultIntegrations as getDefaultIntegrations$1, init as init$1 } from "@bugtrack/browser";
import { applySdkMetadata } from "@bugtrack/core";
import { solidErrorsIntegration } from "./errors.js";
// src/solid2/client/sdk.ts
/**
* Initializes the Solid SDK for Solid 2.
*/
function init(options) {
	const opts = {
		defaultIntegrations: getDefaultIntegrations(options),
		...options
	};
	applySdkMetadata(opts, "solid");
	return init$1(opts);
}
function getDefaultIntegrations(options) {
	return [...getDefaultIntegrations$1(options), solidErrorsIntegration()];
}
export { getDefaultIntegrations, init };

//# sourceMappingURL=sdk.js.map