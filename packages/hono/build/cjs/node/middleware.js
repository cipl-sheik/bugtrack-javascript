let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_server_utils = require("@bugtrack/server-utils");
// src/node/middleware.ts
/**
* BugTrack middleware for Hono applications running in a Node.js environment.
*
* This middleware enhances your Hono application by automatically instrumenting incoming requests and outgoing responses.
* It also applies the necessary patches to ensure BugTrack captures execution context correctly in Node.js.
*
* **Note:** You must initialize BugTrack separately before using this middleware. Typically, this is done by calling `BugTrack.init()` in an `instrument.ts` file and loading it via the Node `--import` flag.
*/
const bugtrack = (app, options) => {
	const bugtrackClient = (0, _bugtrack_core.getClient)();
	if (bugtrackClient === void 0) (0, _bugtrack_core.consoleSandbox)(() => {
		console.warn("[@bugtrack/hono] BugTrack is not initialized. Call `init()` from `@bugtrack/hono/node` in an `instrument.ts` file loaded via `--import` to set up BugTrack for your application.");
	});
	else if (!(bugtrackClient.getOptions()._metadata?.sdk?.name === "bugtrack.javascript.hono")) (0, _bugtrack_core.consoleSandbox)(() => {
		console.warn("[BugTrack] BugTrack was not initialized with `@bugtrack/hono/node`. Please import from `@bugtrack/hono/node` to ensure Hono-specific instrumentation is applied correctly.");
	});
	else bugtrackClient.getOptions().debug && _bugtrack_core.debug.log("BugTrack is initialized, proceeding to set up Hono `bugtrack` middleware.");
	(0, _bugtrack_server_utils.applyHonoPatches)(app);
	return (0, _bugtrack_server_utils.createHonoRequestMiddleware)({
		runtime: "node",
		shouldHandleError: options?.shouldHandleError
	});
};
exports.bugtrack = bugtrack;

//# sourceMappingURL=middleware.js.map