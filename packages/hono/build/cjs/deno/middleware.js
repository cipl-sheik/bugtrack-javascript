let _bugtrack_core = require("@bugtrack/core");
const require_sdk = require("./sdk.js");
let _bugtrack_server_utils_no_diagnostic_channels = require("@bugtrack/server-utils/no-diagnostic-channels");
// src/deno/middleware.ts
/**
* BugTrack middleware for Hono running in a Deno runtime environment.
*/
const bugtrack = (app, options) => {
	options.debug && _bugtrack_core.debug.log("Initialized BugTrack Hono middleware (Deno)");
	require_sdk.init(options);
	(0, _bugtrack_server_utils_no_diagnostic_channels.applyHonoPatches)(app);
	return (0, _bugtrack_server_utils_no_diagnostic_channels.createHonoRequestMiddleware)({
		runtime: "deno",
		shouldHandleError: options.shouldHandleError
	});
};
exports.bugtrack = bugtrack;

//# sourceMappingURL=middleware.js.map