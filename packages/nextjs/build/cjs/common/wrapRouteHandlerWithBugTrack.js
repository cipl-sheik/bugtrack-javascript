let _bugtrack_core = require("@bugtrack/core");
const require_nextNavigationErrorUtils = require("./nextNavigationErrorUtils.js");
const require_responseEnd = require("./utils/responseEnd.js");
const require_tracingUtils = require("./utils/tracingUtils.js");
let _bugtrack_conventions_attributes = require("@bugtrack/conventions/attributes");
let _bugtrack_conventions_op = require("@bugtrack/conventions/op");
// src/common/wrapRouteHandlerWithBugTrack.ts
/**
* Wraps a Next.js App Router Route handler with BugTrack error and performance instrumentation.
*
* NOTICE: This wrapper is for App Router API routes. If you are looking to wrap Pages Router API routes use `wrapApiHandlerWithBugTrack` instead.
*/
function wrapRouteHandlerWithBugTrack(routeHandler, context) {
	const { method, parameterizedRoute, headers } = context;
	return new Proxy(routeHandler, { apply: async (originalFunction, thisArg, args) => {
		const activeSpan = (0, _bugtrack_core.getActiveSpan)();
		const rootSpan = activeSpan ? (0, _bugtrack_core.getRootSpan)(activeSpan) : void 0;
		let edgeRuntimeIsolationScopeOverride;
		if (rootSpan && process.env.NEXT_RUNTIME === "edge") {
			const isolationScope = require_tracingUtils.commonObjectToIsolationScope(headers);
			const { scope } = (0, _bugtrack_core.getCapturedScopesOnSpan)(rootSpan);
			(0, _bugtrack_core.setCapturedScopesOnSpan)(rootSpan, scope ?? new _bugtrack_core.Scope(), isolationScope);
			edgeRuntimeIsolationScopeOverride = isolationScope;
			rootSpan.updateName(`${method} ${parameterizedRoute}`);
			rootSpan.setAttributes({
				[_bugtrack_conventions_attributes.BUGTRACK_SEGMENT_NAME_SOURCE]: "route",
				[_bugtrack_conventions_attributes.BUGTRACK_OP]: _bugtrack_conventions_op.HTTP_SERVER,
				[_bugtrack_conventions_attributes.HTTP_ROUTE]: parameterizedRoute
			});
		}
		return (0, _bugtrack_core.withIsolationScope)(process.env.NEXT_RUNTIME === "edge" ? edgeRuntimeIsolationScopeOverride : (0, _bugtrack_core.getIsolationScope)(), () => {
			return (0, _bugtrack_core.withScope)(async (scope) => {
				scope.setTransactionName(`${method} ${parameterizedRoute}`);
				if (process.env.NEXT_RUNTIME === "edge") {
					const completeHeadersDict = headers ? (0, _bugtrack_core.winterCGHeadersToDict)(headers) : {};
					const incomingPropagationContext = (0, _bugtrack_core.propagationContextFromHeaders)(completeHeadersDict["bugtrack-trace"], completeHeadersDict["baggage"]);
					scope.setPropagationContext(incomingPropagationContext);
					scope.setSDKProcessingMetadata({ normalizedRequest: {
						method,
						headers: completeHeadersDict
					} });
				}
				const response = await (0, _bugtrack_core.handleCallbackErrors)(() => originalFunction.apply(thisArg, args), (error) => {
					const authInterruptStatusCode = require_nextNavigationErrorUtils.getAuthInterruptStatusCode(error);
					if (require_nextNavigationErrorUtils.isRedirectNavigationError(error)) {} else if (require_nextNavigationErrorUtils.isNotFoundNavigationError(error)) {
						if (activeSpan) (0, _bugtrack_core.setHttpStatus)(activeSpan, 404);
						if (rootSpan) (0, _bugtrack_core.setHttpStatus)(rootSpan, 404);
					} else if (authInterruptStatusCode) {
						if (activeSpan) (0, _bugtrack_core.setHttpStatus)(activeSpan, authInterruptStatusCode);
						if (rootSpan) (0, _bugtrack_core.setHttpStatus)(rootSpan, authInterruptStatusCode);
					} else if (require_nextNavigationErrorUtils.isPrerenderControlFlowError(error)) {} else {
						const errorStatus = {
							code: _bugtrack_core.SPAN_STATUS_ERROR,
							message: "internal_error"
						};
						activeSpan?.setStatus(errorStatus);
						rootSpan?.setStatus(errorStatus);
						(0, _bugtrack_core.captureException)(error, { mechanism: {
							handled: false,
							type: "auto.function.nextjs.route_handler"
						} });
					}
				}, () => {
					require_responseEnd.waitUntil(require_responseEnd.flushSafelyWithTimeout());
				});
				try {
					if (response.status) {
						if (activeSpan) (0, _bugtrack_core.setHttpStatus)(activeSpan, response.status);
						if (rootSpan) (0, _bugtrack_core.setHttpStatus)(rootSpan, response.status);
					}
				} catch {}
				return response;
			});
		});
	} });
}
exports.wrapRouteHandlerWithBugTrack = wrapRouteHandlerWithBugTrack;

//# sourceMappingURL=wrapRouteHandlerWithBugTrack.js.map