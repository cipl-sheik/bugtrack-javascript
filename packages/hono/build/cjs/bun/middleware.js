let _bugtrack_core = require("@bugtrack/core");
const require_sdk = require("./sdk.js");
let _bugtrack_server_utils = require("@bugtrack/server-utils");
// src/bun/middleware.ts
/**
* BugTrack middleware for Hono running in a Bun runtime environment.
*/
const bugtrack = (app, options) => {
	options.debug && _bugtrack_core.debug.log("Initialized BugTrack Hono middleware (Bun)");
	require_sdk.init(options);
	(0, _bugtrack_server_utils.applyHonoPatches)(app);
	return (0, _bugtrack_server_utils.createHonoRequestMiddleware)({
		runtime: "bun",
		shouldHandleError: options.shouldHandleError
	});
};
exports.bugtrack = bugtrack;

//# sourceMappingURL=middleware.js.map