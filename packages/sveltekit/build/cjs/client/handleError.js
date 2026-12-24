let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_svelte = require("@bugtrack/svelte");
const require_handleErrorTypes = require("../common/handleErrorTypes.js");
// src/client/handleError.ts
function defaultErrorHandler({ kind, error }) {
	if (kind && kind !== "unknown") return;
	(0, _bugtrack_core.consoleSandbox)(() => {
		console.error(error);
	});
}
/**
* Wrapper for the SvelteKit error handler that sends the error to BugTrack.
*
* @param handleError The original SvelteKit error handler.
*/
function handleErrorWithBugTrack(handleError) {
	const errorHandler = handleError ?? defaultErrorHandler;
	const bugtrackErrorHandler = (input) => {
		if (!require_handleErrorTypes.shouldCaptureError(input, () => isExpectedLegacyError(input))) return errorHandler(input);
		(0, _bugtrack_svelte.captureException)(input.error, { mechanism: {
			type: "auto.function.sveltekit.handle_error",
			handled: !!handleError
		} });
		return errorHandler(input);
	};
	return bugtrackErrorHandler;
}
/**
* Whether a SvelteKit 1.x/2.x error is an expected 4xx we don't want to capture.
*
* SvelteKit 3 errors are classified by `shouldCaptureError` instead.
*/
function isExpectedLegacyError(input) {
	if (input.kind) return false;
	const { status } = input;
	if (status && status >= 400 && status < 500) return true;
	const errorStatus = require_handleErrorTypes.getErrorStatus(input.error);
	return errorStatus !== void 0 && errorStatus >= 400 && errorStatus < 500;
}
exports.handleErrorWithBugTrack = handleErrorWithBugTrack;

//# sourceMappingURL=handleError.js.map