let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_node = require("@bugtrack/node");
const require_buildFilteredIntegrations = require("../shared/buildFilteredIntegrations.js");
const require_lowQualityTransactionPatterns = require("../shared/lowQualityTransactionPatterns.js");
// src/node/sdk.ts
/**
* Initializes BugTrack for Hono running in a Node runtime environment.
*
* This function should be called in an `instrument.ts` file loaded via `--import` to set up BugTrack globally for the application.
*/
function init(options) {
	const existingClient = (0, _bugtrack_core.getClient)();
	if (existingClient) {
		existingClient.getOptions().debug && _bugtrack_core.debug.log("BugTrack is already initialized, skipping re-initialization.");
		return existingClient;
	}
	(0, _bugtrack_core.applySdkMetadata)(options, "hono", ["hono", "node"]);
	const userOptions = (0, _bugtrack_core._INTERNAL_captureOptionsSetByUser)(options);
	const filteredOptions = {
		...userOptions,
		ignoreSpans: [...options.ignoreSpans || [], ...require_lowQualityTransactionPatterns.LOW_QUALITY_TRANSACTION_PATTERNS],
		integrations: require_buildFilteredIntegrations.buildFilteredIntegrations(userOptions.integrations, false)
	};
	return (0, _bugtrack_node.init)(filteredOptions);
}
exports.init = init;

//# sourceMappingURL=sdk.js.map