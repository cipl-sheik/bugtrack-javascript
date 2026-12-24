import { withBugTrack } from "@bugtrack/cloudflare";
import { _INTERNAL_captureOptionsSetByUser, applySdkMetadata, debug } from "@bugtrack/core";
import { applyHonoPatches, createHonoRequestMiddleware } from "@bugtrack/server-utils/no-diagnostic-channels";
import { buildFilteredIntegrations } from "../shared/buildFilteredIntegrations.js";
import { LOW_QUALITY_TRANSACTION_PATTERNS } from "../shared/lowQualityTransactionPatterns.js";
// src/cloudflare/middleware.ts
/**
* BugTrack middleware for Hono on Cloudflare Workers.
*/
function bugtrack(app, options) {
	withBugTrack((env) => {
		const honoOptions = _INTERNAL_captureOptionsSetByUser(typeof options === "function" ? options(env) : options);
		applySdkMetadata(honoOptions, "hono", ["hono", "cloudflare"]);
		honoOptions.debug && debug.log("Initialized BugTrack Hono middleware (Cloudflare)");
		const { shouldHandleError: _shouldHandleError, ...sdkOptions } = honoOptions;
		return {
			...sdkOptions,
			ignoreSpans: [...honoOptions.ignoreSpans || [], ...LOW_QUALITY_TRANSACTION_PATTERNS],
			integrations: buildFilteredIntegrations(honoOptions.integrations, true)
		};
	}, app);
	applyHonoPatches(app);
	return createHonoRequestMiddleware({
		runtime: "cloudflare",
		resolveShouldHandleError: (context) => typeof options === "function" ? options(context.env).shouldHandleError : options.shouldHandleError
	});
}
export { bugtrack };

//# sourceMappingURL=middleware.js.map