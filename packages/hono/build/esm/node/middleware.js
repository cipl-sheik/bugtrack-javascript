import { consoleSandbox, debug, getClient } from "@bugtrack/core";
import { applyHonoPatches, createHonoRequestMiddleware } from "@bugtrack/server-utils";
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
	const bugtrackClient = getClient();
	if (bugtrackClient === void 0) consoleSandbox(() => {
		console.warn("[@bugtrack/hono] BugTrack is not initialized. Call `init()` from `@bugtrack/hono/node` in an `instrument.ts` file loaded via `--import` to set up BugTrack for your application.");
	});
	else if (!(bugtrackClient.getOptions()._metadata?.sdk?.name === "bugtrack.javascript.hono")) consoleSandbox(() => {
		console.warn("[BugTrack] BugTrack was not initialized with `@bugtrack/hono/node`. Please import from `@bugtrack/hono/node` to ensure Hono-specific instrumentation is applied correctly.");
	});
	else bugtrackClient.getOptions().debug && debug.log("BugTrack is initialized, proceeding to set up Hono `bugtrack` middleware.");
	applyHonoPatches(app);
	return createHonoRequestMiddleware({
		runtime: "node",
		shouldHandleError: options?.shouldHandleError
	});
};
export { bugtrack };

//# sourceMappingURL=middleware.js.map