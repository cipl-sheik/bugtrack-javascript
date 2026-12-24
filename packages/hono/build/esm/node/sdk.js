import { _INTERNAL_captureOptionsSetByUser, applySdkMetadata, debug, getClient } from "@bugtrack/core";
import { init as init$1 } from "@bugtrack/node";
import { buildFilteredIntegrations } from "../shared/buildFilteredIntegrations.js";
import { LOW_QUALITY_TRANSACTION_PATTERNS } from "../shared/lowQualityTransactionPatterns.js";
// src/node/sdk.ts
/**
* Initializes BugTrack for Hono running in a Node runtime environment.
*
* This function should be called in an `instrument.ts` file loaded via `--import` to set up BugTrack globally for the application.
*/
function init(options) {
	const existingClient = getClient();
	if (existingClient) {
		existingClient.getOptions().debug && debug.log("BugTrack is already initialized, skipping re-initialization.");
		return existingClient;
	}
	applySdkMetadata(options, "hono", ["hono", "node"]);
	const userOptions = _INTERNAL_captureOptionsSetByUser(options);
	const filteredOptions = {
		...userOptions,
		ignoreSpans: [...options.ignoreSpans || [], ...LOW_QUALITY_TRANSACTION_PATTERNS],
		integrations: buildFilteredIntegrations(userOptions.integrations, false)
	};
	return init$1(filteredOptions);
}
export { init };

//# sourceMappingURL=sdk.js.map