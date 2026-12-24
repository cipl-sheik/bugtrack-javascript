import { addHandler, isErrorEvent, maybeInstrument, triggerHandlers } from "@bugtrack/core";
import { WINDOW } from "../helpers.js";
// src/instrument/globalHandlers.ts
/**
* Add a handler for errors that reach the global `error` event.
*
* @hidden
*/
function addGlobalErrorHandler(handler) {
	addHandler("error", handler);
	maybeInstrument("error", () => WINDOW.addEventListener?.("error", triggerGlobalErrorHandlers));
}
/**
* Add a handler for rejections that reach the global `unhandledrejection` event.
*
* @hidden
*/
function addGlobalUnhandledRejectionHandler(handler) {
	addHandler("unhandledrejection", handler);
	maybeInstrument("unhandledrejection", () => WINDOW.addEventListener?.("unhandledrejection", triggerGlobalUnhandledRejectionHandlers));
}
/**
* Trigger the global error handlers for an `error` event, as if it had just been dispatched on the global object.
* The CDN loader uses this to replay errors it buffered before the SDK was loaded.
*
* @hidden
*/
function triggerGlobalErrorHandlers(event) {
	triggerHandlers("error", getHandlerDataFromErrorEvent(event));
}
/**
* Trigger the global unhandled rejection handlers for an `unhandledrejection` event, as if it had just been
* dispatched on the global object. The CDN loader uses this to replay rejections it buffered before the SDK was loaded.
*
* @hidden
*/
function triggerGlobalUnhandledRejectionHandlers(event) {
	triggerHandlers("unhandledrejection", event);
}
function getHandlerDataFromErrorEvent(event) {
	if (isErrorEvent(event)) {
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
export { addGlobalErrorHandler, addGlobalUnhandledRejectionHandler, triggerGlobalErrorHandlers, triggerGlobalUnhandledRejectionHandlers };

//# sourceMappingURL=globalHandlers.js.map