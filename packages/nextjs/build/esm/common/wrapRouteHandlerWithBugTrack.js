import { SPAN_STATUS_ERROR, Scope, captureException, getActiveSpan, getCapturedScopesOnSpan, getIsolationScope, getRootSpan, handleCallbackErrors, propagationContextFromHeaders, setCapturedScopesOnSpan, setHttpStatus, winterCGHeadersToDict, withIsolationScope, withScope } from "@bugtrack/core";
import { getAuthInterruptStatusCode, isNotFoundNavigationError, isPrerenderControlFlowError, isRedirectNavigationError } from "./nextNavigationErrorUtils.js";
import { flushSafelyWithTimeout, waitUntil } from "./utils/responseEnd.js";
import { commonObjectToIsolationScope } from "./utils/tracingUtils.js";
import { BUGTRACK_OP, BUGTRACK_SEGMENT_NAME_SOURCE, HTTP_ROUTE } from "@bugtrack/conventions/attributes";
import { HTTP_SERVER } from "@bugtrack/conventions/op";
// src/common/wrapRouteHandlerWithBugTrack.ts
/**
* Wraps a Next.js App Router Route handler with BugTrack error and performance instrumentation.
*
* NOTICE: This wrapper is for App Router API routes. If you are looking to wrap Pages Router API routes use `wrapApiHandlerWithBugTrack` instead.
*/
function wrapRouteHandlerWithBugTrack(routeHandler, context) {
	const { method, parameterizedRoute, headers } = context;
	return new Proxy(routeHandler, { apply: async (originalFunction, thisArg, args) => {
		const activeSpan = getActiveSpan();
		const rootSpan = activeSpan ? getRootSpan(activeSpan) : void 0;
		let edgeRuntimeIsolationScopeOverride;
		if (rootSpan && process.env.NEXT_RUNTIME === "edge") {
			const isolationScope = commonObjectToIsolationScope(headers);
			const { scope } = getCapturedScopesOnSpan(rootSpan);
			setCapturedScopesOnSpan(rootSpan, scope ?? new Scope(), isolationScope);
			edgeRuntimeIsolationScopeOverride = isolationScope;
			rootSpan.updateName(`${method} ${parameterizedRoute}`);
			rootSpan.setAttributes({
				[BUGTRACK_SEGMENT_NAME_SOURCE]: "route",
				[BUGTRACK_OP]: HTTP_SERVER,
				[HTTP_ROUTE]: parameterizedRoute
			});
		}
		return withIsolationScope(process.env.NEXT_RUNTIME === "edge" ? edgeRuntimeIsolationScopeOverride : getIsolationScope(), () => {
			return withScope(async (scope) => {
				scope.setTransactionName(`${method} ${parameterizedRoute}`);
				if (process.env.NEXT_RUNTIME === "edge") {
					const completeHeadersDict = headers ? winterCGHeadersToDict(headers) : {};
					const incomingPropagationContext = propagationContextFromHeaders(completeHeadersDict["bugtrack-trace"], completeHeadersDict["baggage"]);
					scope.setPropagationContext(incomingPropagationContext);
					scope.setSDKProcessingMetadata({ normalizedRequest: {
						method,
						headers: completeHeadersDict
					} });
				}
				const response = await handleCallbackErrors(() => originalFunction.apply(thisArg, args), (error) => {
					const authInterruptStatusCode = getAuthInterruptStatusCode(error);
					if (isRedirectNavigationError(error)) {} else if (isNotFoundNavigationError(error)) {
						if (activeSpan) setHttpStatus(activeSpan, 404);
						if (rootSpan) setHttpStatus(rootSpan, 404);
					} else if (authInterruptStatusCode) {
						if (activeSpan) setHttpStatus(activeSpan, authInterruptStatusCode);
						if (rootSpan) setHttpStatus(rootSpan, authInterruptStatusCode);
					} else if (isPrerenderControlFlowError(error)) {} else {
						const errorStatus = {
							code: SPAN_STATUS_ERROR,
							message: "internal_error"
						};
						activeSpan?.setStatus(errorStatus);
						rootSpan?.setStatus(errorStatus);
						captureException(error, { mechanism: {
							handled: false,
							type: "auto.function.nextjs.route_handler"
						} });
					}
				}, () => {
					waitUntil(flushSafelyWithTimeout());
				});
				try {
					if (response.status) {
						if (activeSpan) setHttpStatus(activeSpan, response.status);
						if (rootSpan) setHttpStatus(rootSpan, response.status);
					}
				} catch {}
				return response;
			});
		});
	} });
}
export { wrapRouteHandlerWithBugTrack };

//# sourceMappingURL=wrapRouteHandlerWithBugTrack.js.map