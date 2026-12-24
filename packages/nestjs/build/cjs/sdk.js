let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_node = require("@bugtrack/node");
const require_nest = require("./integrations/nest.js");
// src/sdk.ts
/**
* Initializes the NestJS SDK
*/
function init(options = {}) {
	const opts = {
		defaultIntegrations: getDefaultIntegrations(options),
		...(0, _bugtrack_core._INTERNAL_captureOptionsSetByUser)(options)
	};
	(0, _bugtrack_core.applySdkMetadata)(opts, "nestjs", ["nestjs", "node"]);
	return (0, _bugtrack_node.init)(opts);
}
/** Get the default integrations for the NestJS SDK. */
function getDefaultIntegrations(options) {
	return [require_nest.nestIntegration(), ...(0, _bugtrack_node.getDefaultIntegrations)(options)];
}
exports.getDefaultIntegrations = getDefaultIntegrations;
exports.init = init;

//# sourceMappingURL=sdk.js.map