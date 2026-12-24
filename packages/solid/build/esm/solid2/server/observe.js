import { BUGTRACK_OP, BUGTRACK_ORIGIN, BUGTRACK_SEGMENT_NAME_SOURCE, CODE_FUNCTION_NAME, HTTP_REQUEST_METHOD, HTTP_ROUTE, URL_PATH_PARAMETER_KEY_BASE } from "@bugtrack/conventions/attributes";
import { FUNCTION, HTTP_SERVER } from "@bugtrack/conventions/op";
import { SPAN_STATUS_ERROR, _INTERNAL_performanceTimeToSeconds, defineIntegration, getActiveSpan, getDefaultIsolationScope, getIsolationScope, getRootSpan, spanToJSON, startInactiveSpan, updateSpanName } from "@bugtrack/core";
import { OBSERVE } from "solid-js";
// src/solid2/server/observe.ts
const INTEGRATION_NAME = "SolidServerObserve";
/** A span for a server function execution, under the span of the request or render that ran it. */
function recordInvocationSpan({ id, at, durationMs, outcome }) {
	const startTime = _INTERNAL_performanceTimeToSeconds(at);
	const endTime = _INTERNAL_performanceTimeToSeconds(at + durationMs, at);
	if (startTime === void 0 || endTime === void 0) return;
	const span = startInactiveSpan({
		name: id,
		startTime,
		onlyIfParent: true,
		attributes: {
			[BUGTRACK_OP]: FUNCTION,
			[BUGTRACK_ORIGIN]: "auto.function.solid.server_function",
			[CODE_FUNCTION_NAME]: id
		}
	});
	if (outcome === "error") span.setStatus({
		code: SPAN_STATUS_ERROR,
		message: "internal_error"
	});
	span.end(endTime);
}
/**
* Names the `http.server` span after the route the router declared for the render, e.g. `GET /user/:id`, unless it
* is named after a route already (by `withBugTrackRouterRouting`).
*/
function nameRequestAfterRenderRoute({ route }) {
	const activeSpan = getActiveSpan();
	if (!route?.name || !route.params || !activeSpan) return;
	const rootSpan = getRootSpan(activeSpan);
	const { attributes } = spanToJSON(rootSpan);
	if (attributes?.[BUGTRACK_OP] !== HTTP_SERVER || attributes[BUGTRACK_SEGMENT_NAME_SOURCE] === "route" || !rootSpan.isRecording()) return;
	const method = attributes[HTTP_REQUEST_METHOD];
	const name = `${typeof method === "string" ? method : "GET"} ${route.name}`;
	updateSpanName(rootSpan, name);
	rootSpan.setAttributes({
		[HTTP_ROUTE]: route.name,
		[BUGTRACK_SEGMENT_NAME_SOURCE]: "route"
	});
	for (const [key, value] of Object.entries(route.params ?? {})) if (typeof value === "string") rootSpan.setAttribute(`${URL_PATH_PARAMETER_KEY_BASE}.${key}`, value);
	const isolationScope = getIsolationScope();
	if (isolationScope !== getDefaultIsolationScope()) isolationScope.setTransactionName(name);
}
/**
* Traces Solid server function executions and names request spans after the rendered route, with any router. Only
* works with Solid's observe and dev builds.
*/
const solidServerObserveIntegration = defineIntegration(() => {
	return {
		name: INTEGRATION_NAME,
		setup() {
			OBSERVE?.records.subscribe("invocation", recordInvocationSpan);
			OBSERVE?.records.subscribe("render", nameRequestAfterRenderRoute);
		}
	};
});
export { solidServerObserveIntegration };

//# sourceMappingURL=observe.js.map