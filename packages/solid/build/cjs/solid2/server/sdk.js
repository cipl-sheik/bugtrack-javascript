let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_node = require("@bugtrack/node");
const require_errors = require("./errors.js");
const require_observe = require("./observe.js");
const require_tracePropagation = require("./tracePropagation.js");
// src/solid2/server/sdk.ts
/**
* Initializes the server side of the Solid SDK for Solid 2.
*/
function init(options) {
	const opts = {
		defaultIntegrations: getDefaultIntegrations(options),
		...options
	};
	(0, _bugtrack_core.applySdkMetadata)(opts, "solid", ["solid", "node"]);
	const client = (0, _bugtrack_node.init)(opts);
	if (client) (0, _bugtrack_node.addServerTimingTraceHeader)(client);
	return client;
}
function getDefaultIntegrations(options) {
	return [
		...(0, _bugtrack_node.getDefaultIntegrations)(options),
		require_errors.solidServerErrorsIntegration(),
		require_tracePropagation.solidServerTracePropagationIntegration(),
		require_observe.solidServerObserveIntegration()
	];
}
exports.getDefaultIntegrations = getDefaultIntegrations;
exports.init = init;

//# sourceMappingURL=sdk.js.map