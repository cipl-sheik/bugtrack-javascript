let _bugtrack_core = require("@bugtrack/core");
const require_helpers = require("../helpers.js");
// src/instrument/globalHandlers.ts
/**
* Add a handler for errors that reach the global `error` event.
*
* @hidden
*/
function addGlobalErrorHandler(handler) {
	(0, _bugtrack_core.addHandler)("error", handler);
	(0, _bugtrack_core.maybeInstrument)("error", () => require_helpers.WINDOW.addEventListener?.("error", triggerGlobalErrorHandlers));
}
/**
* Add a handler for rejections that reach the global `unhandledrejection` event.
*
* @hidden
*/
function addGlobalUnhandledRejectionHandler(handler) {
	(0, _bugtrack_core.addHandler)("unhandledrejection", handler);
	(0, _bugtrack_core.maybeInstrument)("unhandledrejection", () => require_helpers.WINDOW.addEventListener?.("unhandledrejection", triggerGlobalUnhandledRejectionHandlers));
}
/**
* Trigger the global error handlers for an `error` event, as if it had just been dispatched on the global object.
* The CDN loader uses this to replay errors it buffered before the SDK was loaded.
*
* @hidden
*/
function triggerGlobalErrorHandlers(event) {
	(0, _bugtrack_core.triggerHandlers)("error", getHandlerDataFromErrorEvent(event));
}
/**
* Trigger the global unhandled rejection handlers for an `unhandledrejection` event, as if it had just been
* dispatched on the global object. The CDN loader uses this to replay rejections it buffered before the SDK was loaded.
*
* @hidden
*/
function triggerGlobalUnhandledRejectionHandlers(event) {
	(0, _bugtrack_core.triggerHandlers)("unhandledrejection", event);
}
function getHandlerDataFromErrorEvent(event) {
	if ((0, _bugtrack_core.isErrorEvent)(event)) {
		const { message, filename, lineno, colno, error } = event;
		return {
			msg: message,
			url: filename,
			line: lineno,
			column: colno,
			error
		};
	}
	return { msg: event };
}
exports.addGlobalErrorHandler = addGlobalErrorHandler;
exports.addGlobalUnhandledRejectionHandler = addGlobalUnhandledRejectionHandler;
exports.triggerGlobalErrorHandlers = triggerGlobalErrorHandlers;
exports.triggerGlobalUnhandledRejectionHandlers = triggerGlobalUnhandledRejectionHandlers;

//# sourceMappingURL=globalHandlers.js.map