let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_deno = require("@bugtrack/deno");
const require_buildFilteredIntegrations = require("../shared/buildFilteredIntegrations.js");
const require_lowQualityTransactionPatterns = require("../shared/lowQualityTransactionPatterns.js");
// src/deno/sdk.ts
/**
* Initializes BugTrack for Hono running in a Deno runtime environment.
*
* In general, it is recommended to initialize BugTrack via the `bugtrack()` middleware, as it sets up everything by default and calls `init` internally.
*
* When manually calling `init`, add the `honoIntegration` to the `integrations` array to set up the Hono integration.
*/
function init(options) {
	const existingClient = (0, _bugtrack_core.getClient)();
	if (existingClient) {
		(0, _bugtrack_core.consoleSandbox)(() => {
			console.warn("[BugTrack] BugTrack is already initialized. BugTrack should only be initialized once, through the `bugtrack()` middleware. Remove the `BugTrack.init()` call, if one exists.");
		});
		return existingClient;
	}
	(0, _bugtrack_core.applySdkMetadata)(options, "hono", ["hono", "deno"]);
	const userOptions = (0, _bugtrack_core._INTERNAL_captureOptionsSetByUser)(options);
	const filteredOptions = {
		...userOptions,
		ignoreSpans: [...options.ignoreSpans || [], ...require_lowQualityTransactionPatterns.LOW_QUALITY_TRANSACTION_PATTERNS],
		integrations: require_buildFilteredIntegrations.buildFilteredIntegrations(userOptions.integrations, false)
	};
	return (0, _bugtrack_deno.init)(filteredOptions);
}
exports.init = init;

//# sourceMappingURL=sdk.js.map