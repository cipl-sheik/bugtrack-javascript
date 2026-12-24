let _bugtrack_browser = require("@bugtrack/browser");
let _bugtrack_core = require("@bugtrack/core");
// src/error.ts
/**
* Recurse through `error.cause` chain to set cause on an error.
*/
function setCause(error, cause) {
	const seenErrors = /* @__PURE__ */ new WeakSet();
	function recurse(error, cause) {
		if (seenErrors.has(error)) return;
		if (error.cause) {
			if (!(0, _bugtrack_core.isError)(error.cause)) return;
			seenErrors.add(error);
			return recurse(error.cause, cause);
		}
		error.cause = cause;
	}
	recurse(error, cause);
}
/**
* Captures an error that was thrown by a React ErrorBoundary or React root.
*
* @param error The error to capture.
* @param errorInfo The errorInfo provided by React.
* @param hint Optional additional data to attach to the BugTrack event.
* @returns the id of the captured BugTrack event.
*/
function captureReactException(error, { componentStack }, hint) {
	if ((0, _bugtrack_core.isError)(error) && componentStack) {
		const errorBoundaryError = new Error(error.message);
		errorBoundaryError.name = `React ErrorBoundary ${error.name}`;
		errorBoundaryError.stack = componentStack;
		setCause(error, errorBoundaryError);
	}
	return (0, _bugtrack_browser.captureException)(error, hint);
}
/**
* Creates an error handler that can be used with the `onCaughtError`, `onUncaughtError`,
* and `onRecoverableError` options in `createRoot` and `hydrateRoot` React DOM methods.
*
* @param callback An optional callback that will be called after the error is captured.
* Use this to add custom handling for errors.
*
* The type of `errorInfo` comes from the place where the handler is used. Thus the callback gets the error info
* type of the root option, for example with `errorBoundary` in `onCaughtError`.
*
* @example
*
* ```JavaScript
* const root = createRoot(container, {
*  onCaughtError: BugTrack.reactErrorHandler(),
*  onUncaughtError: BugTrack.reactErrorHandler((error, errorInfo) => {
*    console.warn('Caught error', error, errorInfo.componentStack);
*  });
* });
* ```
*/
function reactErrorHandler(callback) {
	return (error, errorInfo) => {
		const hasCallback = !!callback;
		const eventId = captureReactException(error, errorInfo, { mechanism: {
			handled: hasCallback,
			type: "auto.function.react.error_handler"
		} });
		if (hasCallback) callback(error, errorInfo, eventId);
	};
}
exports.captureReactException = captureReactException;
exports.reactErrorHandler = reactErrorHandler;
exports.setCause = setCause;

//# sourceMappingURL=error.js.map