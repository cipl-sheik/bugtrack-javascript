// src/common/handleErrorTypes.ts
/**
* Reads the HTTP status off an error. In SvelteKit 3, `app`, `framework` and `validation` errors
* all carry their status here.
*/
function getErrorStatus(error) {
	if (error == null || typeof error !== "object") return;
	const { status } = error;
	return typeof status === "number" ? status : void 0;
}
/**
* Whether an error passed to `handleError` should be sent to BugTrack.
*
* @param isExpectedLegacyError checks whether a SvelteKit 1.x/2.x error is an expected one. Those
* versions have no `kind`, and what counts as expected differs between server and client.
*/
function shouldCaptureError(input, isExpectedLegacyError) {
	if (input.kind) return shouldCaptureCaughtError(input);
	return !isExpectedLegacyError();
}
/**
* The SvelteKit 3+ rule. Every error reaches `handleError` there — including expected ones thrown
* with `error(...)` and framework errors like 404s, neither of which showed up here on SvelteKit 2.
* We apply the same rule the rest of the SDK uses for thrown `HttpError`s (see `sendErrorToBugTrack`):
* 4xx are expected and noisy, 5xx are worth reporting.
*/
function shouldCaptureCaughtError(input) {
	if (input.kind === "validation") return false;
	if (input.kind === "unknown") return true;
	const status = getErrorStatus(input.error);
	return status === void 0 || status >= 500;
}
exports.getErrorStatus = getErrorStatus;
exports.shouldCaptureError = shouldCaptureError;

//# sourceMappingURL=handleErrorTypes.js.map