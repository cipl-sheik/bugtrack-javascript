let _bugtrack_conventions_attributes = require("@bugtrack/conventions/attributes");
let _bugtrack_conventions_op = require("@bugtrack/conventions/op");
let _bugtrack_core = require("@bugtrack/core");
let solid_js = require("solid-js");
// src/solid2/server/observe.ts
const INTEGRATION_NAME = "SolidServerObserve";
/** A span for a server function execution, under the span of the request or render that ran it. */
function recordInvocationSpan({ id, at, durationMs, outcome }) {
	const startTime = (0, _bugtrack_core._INTERNAL_performanceTimeToSeconds)(at);
	const endTime = (0, _bugtrack_core._INTERNAL_performanceTimeToSeconds)(at + durationMs, at);
	if (startTime === void 0 || endTime === void 0) return;
	const span = (0, _bugtrack_core.startInactiveSpan)({
		name: id,
		startTime,
		onlyIfParent: true,
		attributes: {
			[_bugtrack_conventions_attributes.BUGTRACK_OP]: _bugtrack_conventions_op.FUNCTION,
			[_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: "auto.function.solid.server_function",
			[_bugtrack_conventions_attributes.CODE_FUNCTION_NAME]: id
		}
	});
	if (outcome === "error") span.setStatus({
		code: _bugtrack_core.SPAN_STATUS_ERROR,
		message: "internal_error"
	});
	span.end(endTime);
}
/**
* Names the `http.server` span after the route the router declared for the render, e.g. `GET /user/:id`, unless it
* is named after a route already (by `withBugTrackRouterRouting`).
*/
function nameRequestAfterRenderRoute({ route }) {
	const activeSpan = (0, _bugtrack_core.getActiveSpan)();
	if (!route?.name || !route.params || !activeSpan) return;
	const rootSpan = (0, _bugtrack_core.getRootSpan)(activeSpan);
	const { attributes } = (0, _bugtrack_core.spanToJSON)(rootSpan);
	if (attributes?.[_bugtrack_conventions_attributes.BUGTRACK_OP] !== _bugtrack_conventions_op.HTTP_SERVER || attributes[_bugtrack_conventions_attributes.BUGTRACK_SEGMENT_NAME_SOURCE] === "route" || !rootSpan.isRecording()) return;
	const method = attributes[_bugtrack_conventions_attributes.HTTP_REQUEST_METHOD];
	const name = `${typeof method === "string" ? method : "GET"} ${route.name}`;
	(0, _bugtrack_core.updateSpanName)(rootSpan, name);
	rootSpan.setAttributes({
		[_bugtrack_conventions_attributes.HTTP_ROUTE]: route.name,
		[_bugtrack_conventions_attributes.BUGTRACK_SEGMENT_NAME_SOURCE]: "route"
	});
	for (const [key, value] of Object.entries(route.params ?? {})) if (typeof value === "string") rootSpan.setAttribute(`${_bugtrack_conventions_attributes.URL_PATH_PARAMETER_KEY_BASE}.${key}`, value);
	const isolationScope = (0, _bugtrack_core.getIsolationScope)();
	if (isolationScope !== (0, _bugtrack_core.getDefaultIsolationScope)()) isolationScope.setTransactionName(name);
}
/**
* Traces Solid server function executions and names request spans after the rendered route, with any router. Only
* works with Solid's observe and dev builds.
*/
const solidServerObserveIntegration = (0, _bugtrack_core.defineIntegration)(() => {
	return {
		name: INTEGRATION_NAME,
		setup() {
			solid_js.OBSERVE?.records.subscribe("invocation", recordInvocationSpan);
			solid_js.OBSERVE?.records.subscribe("render", nameRequestAfterRenderRoute);
		}
	};
});
exports.solidServerObserveIntegration = solidServerObserveIntegration;

//# sourceMappingURL=observe.js.map