let _bugtrack_cloudflare = require("@bugtrack/cloudflare");
let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_server_utils_no_diagnostic_channels = require("@bugtrack/server-utils/no-diagnostic-channels");
const require_buildFilteredIntegrations = require("../shared/buildFilteredIntegrations.js");
const require_lowQualityTransactionPatterns = require("../shared/lowQualityTransactionPatterns.js");
// src/cloudflare/middleware.ts
/**
* BugTrack middleware for Hono on Cloudflare Workers.
*/
function bugtrack(app, options) {
	(0, _bugtrack_cloudflare.withBugTrack)((env) => {
		const honoOptions = (0, _bugtrack_core._INTERNAL_captureOptionsSetByUser)(typeof options === "function" ? options(env) : options);
		(0, _bugtrack_core.applySdkMetadata)(honoOptions, "hono", ["hono", "cloudflare"]);
		honoOptions.debug && _bugtrack_core.debug.log("Initialized BugTrack Hono middleware (Cloudflare)");
		const { shouldHandleError: _shouldHandleError, ...sdkOptions } = honoOptions;
		return {
			...sdkOptions,
			ignoreSpans: [...honoOptions.ignoreSpans || [], ...require_lowQualityTransactionPatterns.LOW_QUALITY_TRANSACTION_PATTERNS],
			integrations: require_buildFilteredIntegrations.buildFilteredIntegrations(honoOptions.integrations, true)
		};
	}, app);
	(0, _bugtrack_server_utils_no_diagnostic_channels.applyHonoPatches)(app);
	return (0, _bugtrack_server_utils_no_diagnostic_channels.createHonoRequestMiddleware)({
		runtime: "cloudflare",
		resolveShouldHandleError: (context) => typeof options === "function" ? options(context.env).shouldHandleError : options.shouldHandleError
	});
}
exports.bugtrack = bugtrack;

//# sourceMappingURL=middleware.js.map