let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_core_browser = require("@bugtrack/core/browser");
let _bugtrack_conventions_attributes = require("@bugtrack/conventions/attributes");
let _bugtrack_conventions_op = require("@bugtrack/conventions/op");
let _bugtrack_svelte = require("@bugtrack/svelte");
const require_utils = require("../common/utils.js");
// src/client/load.ts
function sendErrorToBugTrack(e) {
	const objectifiedErr = (0, _bugtrack_core.objectify)(e);
	if (require_utils.isRedirect(objectifiedErr) || require_utils.isHttpError(objectifiedErr) && objectifiedErr.status < 500 && objectifiedErr.status >= 400) return objectifiedErr;
	(0, _bugtrack_svelte.captureException)(objectifiedErr, { mechanism: {
		type: "auto.function.sveltekit.load",
		handled: false
	} });
	return objectifiedErr;
}
/**
* Wrap load function with BugTrack. This wrapper will
*
* - catch errors happening during the execution of `load`
* - create a load span if performance monitoring is enabled
* - attach tracing Http headers to `fetch` requests if performance monitoring is enabled to get connected traces.
* - add a fetch breadcrumb for every `fetch` request
*
* Note that tracing Http headers are only attached if the url matches the specified `tracePropagationTargets`
* entries to avoid CORS errors.
*
* @param origLoad SvelteKit user defined load function
*/
function wrapLoadWithBugTrack(origLoad) {
	return new Proxy(origLoad, { apply: (wrappingTarget, thisArg, args) => {
		const event = args[0];
		if (event.__bugtrack_wrapped__) return wrappingTarget.apply(thisArg, args);
		const patchedEvent = { ...event };
		(0, _bugtrack_core.addNonEnumerableProperty)(patchedEvent, "__bugtrack_wrapped__", true);
		const routeId = require_utils.getRouteId(event);
		const pathname = require_utils.getPathname(event);
		const routeOrPathname = routeId ? routeId : pathname;
		const client = (0, _bugtrack_core.getClient)();
		const hasSpanStreaming = !!client && (0, _bugtrack_core.hasSpanStreamingEnabled)(client);
		return (0, _bugtrack_core_browser.startSpan)({
			name: hasSpanStreaming ? "load" : routeOrPathname,
			attributes: {
				[_bugtrack_conventions_attributes.BUGTRACK_OP]: _bugtrack_conventions_op.FUNCTION,
				[_bugtrack_conventions_attributes.CODE_FUNCTION_NAME]: "load",
				[_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: "auto.function.sveltekit",
				[_bugtrack_conventions_attributes.BUGTRACK_SEGMENT_NAME_SOURCE]: routeId ? "route" : "url",
				[_bugtrack_conventions_attributes.URL_PATH]: pathname,
				...routeId && { [_bugtrack_conventions_attributes.URL_TEMPLATE]: routeId },
				...hasSpanStreaming && { [_bugtrack_conventions_attributes.BUGTRACK_DESCRIPTION]: routeOrPathname }
			}
		}, () => (0, _bugtrack_core.handleCallbackErrors)(() => wrappingTarget.apply(thisArg, [patchedEvent]), sendErrorToBugTrack));
	} });
}
exports.wrapLoadWithBugTrack = wrapLoadWithBugTrack;

//# sourceMappingURL=load.js.map