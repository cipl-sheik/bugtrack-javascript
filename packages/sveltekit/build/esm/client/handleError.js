import { consoleSandbox } from "@bugtrack/core";
import { captureException as captureException$1 } from "@bugtrack/svelte";
import { getErrorStatus, shouldCaptureError } from "../common/handleErrorTypes.js";
// src/client/handleError.ts
function defaultErrorHandler({ kind, error }) {
	if (kind && kind !== "unknown") return;
	consoleSandbox(() => {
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
		if (!shouldCaptureError(input, () => isExpectedLegacyError(input))) return errorHandler(input);
		captureException$1(input.error, { mechanism: {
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
	const errorStatus = getErrorStatus(input.error);
	return errorStatus !== void 0 && errorStatus >= 400 && errorStatus < 500;
}
export { handleErrorWithBugTrack };

//# sourceMappingURL=handleError.js.map