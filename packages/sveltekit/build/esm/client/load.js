import { addNonEnumerableProperty, getClient, handleCallbackErrors, hasSpanStreamingEnabled, objectify } from "@bugtrack/core";
import { startSpan as startSpan$1 } from "@bugtrack/core/browser";
import { BUGTRACK_DESCRIPTION, BUGTRACK_OP, BUGTRACK_ORIGIN, BUGTRACK_SEGMENT_NAME_SOURCE, CODE_FUNCTION_NAME, URL_PATH, URL_TEMPLATE } from "@bugtrack/conventions/attributes";
import { FUNCTION } from "@bugtrack/conventions/op";
import { captureException as captureException$1 } from "@bugtrack/svelte";
import { getPathname, getRouteId, isHttpError, isRedirect } from "../common/utils.js";
// src/client/load.ts
function sendErrorToBugTrack(e) {
	const objectifiedErr = objectify(e);
	if (isRedirect(objectifiedErr) || isHttpError(objectifiedErr) && objectifiedErr.status < 500 && objectifiedErr.status >= 400) return objectifiedErr;
	captureException$1(objectifiedErr, { mechanism: {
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
		addNonEnumerableProperty(patchedEvent, "__bugtrack_wrapped__", true);
		const routeId = getRouteId(event);
		const pathname = getPathname(event);
		const routeOrPathname = routeId ? routeId : pathname;
		const client = getClient();
		const hasSpanStreaming = !!client && hasSpanStreamingEnabled(client);
		return startSpan$1({
			name: hasSpanStreaming ? "load" : routeOrPathname,
			attributes: {
				[BUGTRACK_OP]: FUNCTION,
				[CODE_FUNCTION_NAME]: "load",
				[BUGTRACK_ORIGIN]: "auto.function.sveltekit",
				[BUGTRACK_SEGMENT_NAME_SOURCE]: routeId ? "route" : "url",
				[URL_PATH]: pathname,
				...routeId && { [URL_TEMPLATE]: routeId },
				...hasSpanStreaming && { [BUGTRACK_DESCRIPTION]: routeOrPathname }
			}
		}, () => handleCallbackErrors(() => wrappingTarget.apply(thisArg, [patchedEvent]), sendErrorToBugTrack));
	} });
}
export { wrapLoadWithBugTrack };

//# sourceMappingURL=load.js.map