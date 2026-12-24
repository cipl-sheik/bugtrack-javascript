let _bugtrack_core = require("@bugtrack/core");
const require_debug_build = require("../debug-build.js");
let _bugtrack_browser_utils = require("@bugtrack/browser-utils");
const require_eventbuilder = require("../eventbuilder.js");
const require_globalHandlers = require("../instrument/globalHandlers.js");
const require_helpers = require("../helpers.js");
// src/integrations/globalhandlers.ts
const INTEGRATION_NAME = "GlobalHandlers";
const _globalHandlersIntegration = ((options = {}) => {
	const _options = {
		onerror: true,
		onunhandledrejection: true,
		...options
	};
	return {
		name: INTEGRATION_NAME,
		setupOnce() {
			Error.stackTraceLimit = 50;
		},
		setup(client) {
			if (_options.onerror) {
				_installGlobalOnErrorHandler(client);
				globalHandlerLog("onerror");
			}
			if (_options.onunhandledrejection) {
				_installGlobalOnUnhandledRejectionHandler(client);
				globalHandlerLog("onunhandledrejection");
			}
		}
	};
});
/**
* Captures uncaught errors and unhandled promise rejections.
*
* This integration is enabled by default.
*
* Disable when: You most likely don't want to disable this integration! Be careful:
* BugTrack will no longer capture uncaught errors and unhandled promise rejections.
* Only disable this integration if you don't want uncaught errors in BugTrack, or you reliably capture them yourself.
* Manually caught errors do not count as unhandled in {@link https://docs.bugtrack.io/product/releases/health/ release health} by default.
* Stack traces can also get shorter, because this integration raises `Error.stackTraceLimit` to 50.
*
* @see https://docs.bugtrack.io/platforms/javascript/configuration/integrations/globalhandlers/ (pick your platform e.g. Next.js)
*/
const globalHandlersIntegration = (0, _bugtrack_core.defineIntegration)(_globalHandlersIntegration);
function _installGlobalOnErrorHandler(client) {
	require_globalHandlers.addGlobalErrorHandler((data) => {
		const { stackParser, attachStacktrace } = getOptions();
		if ((0, _bugtrack_core.getClient)() !== client || require_helpers.shouldIgnoreOnError(data)) return;
		const { msg, url, line, column, error } = data;
		const event = _enhanceEventWithInitialFrame(require_eventbuilder.eventFromUnknownInput(stackParser, error || msg, void 0, attachStacktrace, false), url, line, column);
		event.level = "error";
		(0, _bugtrack_core.captureEvent)(event, {
			originalException: error,
			mechanism: {
				handled: false,
				type: "auto.browser.global_handlers.onerror"
			}
		});
	});
}
function _installGlobalOnUnhandledRejectionHandler(client) {
	require_globalHandlers.addGlobalUnhandledRejectionHandler((e) => {
		const { stackParser, attachStacktrace } = getOptions();
		if ((0, _bugtrack_core.getClient)() !== client || require_helpers.shouldIgnoreOnError()) return;
		const error = _getUnhandledRejectionError(e);
		const event = (0, _bugtrack_core.isPrimitive)(error) ? _eventFromRejectionWithPrimitive(error) : require_eventbuilder.eventFromUnknownInput(stackParser, error, void 0, attachStacktrace, true);
		event.level = "error";
		(0, _bugtrack_core.captureEvent)(event, {
			originalException: error,
			mechanism: {
				handled: false,
				type: "auto.browser.global_handlers.onunhandledrejection"
			}
		});
	});
}
/**
*
*/
function _getUnhandledRejectionError(error) {
	if ((0, _bugtrack_core.isPrimitive)(error)) return error;
	try {
		if ("reason" in error) return error.reason;
		if ("detail" in error && "reason" in error.detail) return error.detail.reason;
	} catch {}
	return error;
}
/**
* Create an event from a promise rejection where the `reason` is a primitive.
*
* @param reason: The `reason` property of the promise rejection
* @returns An Event object with an appropriate `exception` value
*/
function _eventFromRejectionWithPrimitive(reason) {
	return { exception: { values: [{
		type: "UnhandledRejection",
		value: `Non-Error promise rejection captured with value: ${String(reason)}`
	}] } };
}
/**
* Adds a frame built from the error location when the event has none.
*/
function _enhanceEventWithInitialFrame(event, url, lineno, colno) {
	const e = event.exception = event.exception || {};
	const ev = e.values = e.values || [];
	const ev0 = ev[0] = ev[0] || {};
	const ev0s = ev0.stacktrace = ev0.stacktrace || {};
	const ev0sf = ev0s.frames = ev0s.frames || [];
	if (ev0sf.length === 0) ev0sf.push({
		colno,
		lineno,
		filename: getFilenameFromUrl(url) ?? (0, _bugtrack_browser_utils.getLocationHref)(),
		function: _bugtrack_core.UNKNOWN_FUNCTION,
		in_app: true
	});
	return event;
}
function globalHandlerLog(type) {
	require_debug_build.DEBUG_BUILD && _bugtrack_core.debug.log(`Global Handler attached: ${type}`);
}
function getOptions() {
	return (0, _bugtrack_core.getClient)()?.getOptions() || {
		stackParser: () => [],
		attachStacktrace: false
	};
}
function getFilenameFromUrl(url) {
	if (!(0, _bugtrack_core.isString)(url) || url.length === 0) return;
	if (url.startsWith("data:")) return `<${(0, _bugtrack_core.stripDataUrlContent)(url, false)}>`;
	return url;
}
exports._enhanceEventWithInitialFrame = _enhanceEventWithInitialFrame;
exports._eventFromRejectionWithPrimitive = _eventFromRejectionWithPrimitive;
exports._getUnhandledRejectionError = _getUnhandledRejectionError;
exports.globalHandlersIntegration = globalHandlersIntegration;

//# sourceMappingURL=globalhandlers.js.map