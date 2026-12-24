import { debug } from "@bugtrack/core";
import { init } from "./sdk.js";
import { applyHonoPatches, createHonoRequestMiddleware } from "@bugtrack/server-utils/no-diagnostic-channels";
// src/deno/middleware.ts
/**
* BugTrack middleware for Hono running in a Deno runtime environment.
*/
const bugtrack = (app, options) => {
	options.debug && debug.log("Initialized BugTrack Hono middleware (Deno)");
	init(options);
	applyHonoPatches(app);
	return createHonoRequestMiddleware({
		runtime: "deno",
		shouldHandleError: options.shouldHandleError
	});
};
export { bugtrack };

//# sourceMappingURL=middleware.js.map