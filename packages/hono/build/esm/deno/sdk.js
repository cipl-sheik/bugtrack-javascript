import { _INTERNAL_captureOptionsSetByUser, applySdkMetadata, consoleSandbox, getClient } from "@bugtrack/core";
import { init as init$1 } from "@bugtrack/deno";
import { buildFilteredIntegrations } from "../shared/buildFilteredIntegrations.js";
import { LOW_QUALITY_TRANSACTION_PATTERNS } from "../shared/lowQualityTransactionPatterns.js";
// src/deno/sdk.ts
/**
* Initializes BugTrack for Hono running in a Deno runtime environment.
*
* In general, it is recommended to initialize BugTrack via the `bugtrack()` middleware, as it sets up everything by default and calls `init` internally.
*
* When manually calling `init`, add the `honoIntegration` to the `integrations` array to set up the Hono integration.
*/
function init(options) {
	const existingClient = getClient();
	if (existingClient) {
		consoleSandbox(() => {
			console.warn("[BugTrack] BugTrack is already initialized. BugTrack should only be initialized once, through the `bugtrack()` middleware. Remove the `BugTrack.init()` call, if one exists.");
		});
		return existingClient;
	}
	applySdkMetadata(options, "hono", ["hono", "deno"]);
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