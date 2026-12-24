let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_core_server = require("@bugtrack/core/server");
const require_handleErrorTypes = require("../common/handleErrorTypes.js");
const require_utils = require("./utils.js");
// src/server-common/handleError.ts
function defaultErrorHandler(input) {
	if (input.kind === "validation") {
		(0, _bugtrack_core.consoleSandbox)(() => {
			console.error("Remote function schema validation failed:", input.issues);
		});
		return;
	}
	const { kind, error } = input;
	if (kind && kind !== "unknown") return;
	(0, _bugtrack_core.consoleSandbox)(() => {
		if (!kind) {
			console.error(error?.stack);
			return;
		}
		let e = error;
		while (e instanceof Error) {
			if (e.stack) console.error(e.stack);
			e = e.cause;
		}
		if (e) console.error(String(e));
	});
}
/**
* Wrapper for the SvelteKit error handler that sends the error to BugTrack.
*
* @param handleError The original SvelteKit error handler.
*/
function handleErrorWithBugTrack(handleError) {
	const errorHandler = handleError ?? defaultErrorHandler;
	const bugtrackErrorHandler = async (input) => {
		if (!require_handleErrorTypes.shouldCaptureError(input, () => isExpectedLegacyError(input))) return errorHandler(input);
		(0, _bugtrack_core.captureException)(input.error, { mechanism: {
			type: "auto.function.sveltekit.handle_error",
			handled: !!handleError
		} });
		const cloudflareCtx = require_utils.getCloudflareExecutionContext(input.event?.platform);
		if (typeof cloudflareCtx?.waitUntil === "function") await (0, _bugtrack_core_server.flushIfServerless)({ cloudflareCtx });
		else await (0, _bugtrack_core_server.flushIfServerless)();
		return errorHandler(input);
	};
	return bugtrackErrorHandler;
}
/**
* Whether a SvelteKit 1.x/2.x error is an expected one we don't want to capture: a "Not found"
* error for an unmatched route, or any other 4xx.
*
* SvelteKit 3 errors are classified by `shouldCaptureError` instead.
*/
function isExpectedLegacyError(input) {
	if (input.kind) return false;
	const { error, event, status } = input;
	if (!!status && status >= 400 && status < 500) return true;
	const hasNoRouteId = !event?.route?.id;
	const rawStack = error != null && typeof error === "object" && "stack" in error && typeof error.stack === "string" && error.stack || "";
	return hasNoRouteId && rawStack.startsWith("Error: Not found:");
}
exports.handleErrorWithBugTrack = handleErrorWithBugTrack;

//# sourceMappingURL=handleError.js.map