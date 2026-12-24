import { debug } from "@bugtrack/core";
import { init } from "./sdk.js";
import { applyHonoPatches, createHonoRequestMiddleware } from "@bugtrack/server-utils";
// src/bun/middleware.ts
/**
* BugTrack middleware for Hono running in a Bun runtime environment.
*/
const bugtrack = (app, options) => {
	options.debug && debug.log("Initialized BugTrack Hono middleware (Bun)");
	init(options);
	applyHonoPatches(app);
	return createHonoRequestMiddleware({
		runtime: "bun",
		shouldHandleError: options.shouldHandleError
	});
};
export { bugtrack };

//# sourceMappingURL=middleware.js.map