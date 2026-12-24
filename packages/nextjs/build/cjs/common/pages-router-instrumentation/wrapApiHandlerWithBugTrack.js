let _bugtrack_core = require("@bugtrack/core");
const require_span_attributes_with_logic_attached = require("../span-attributes-with-logic-attached.js");
const require_pagesRouterRequestToRequestData = require("../utils/pagesRouterRequestToRequestData.js");
const require_responseEnd = require("../utils/responseEnd.js");
// src/common/pages-router-instrumentation/wrapApiHandlerWithBugTrack.ts
/**
* Wrap the given API route handler with error nad performance monitoring.
*
* @param apiHandler The handler exported from the user's API page route file, which may or may not already be
* wrapped with `withBugTrack`
* @param parameterizedRoute The page's parameterized route.
* @returns The wrapped handler which will always return a Promise.
*/
function wrapApiHandlerWithBugTrack(apiHandler, parameterizedRoute) {
	return new Proxy(apiHandler, { apply: async (wrappingTarget, thisArg, args) => {
		const [req, res] = args;
		if (!req) {
			_bugtrack_core.debug.log(`Wrapped API handler on route "${parameterizedRoute}" was not passed a request object. Will not instrument.`);
			return wrappingTarget.apply(thisArg, args);
		} else if (!res) {
			_bugtrack_core.debug.log(`Wrapped API handler on route "${parameterizedRoute}" was not passed a response object. Will not instrument.`);
			return wrappingTarget.apply(thisArg, args);
		}
		if (req.__withBugTrack_applied__) return wrappingTarget.apply(thisArg, args);
		req.__withBugTrack_applied__ = true;
		return (0, _bugtrack_core.withIsolationScope)(async (isolationScope) => {
			const reqMethod = `${(req.method || "GET").toUpperCase()} `;
			isolationScope.setSDKProcessingMetadata({ normalizedRequest: require_pagesRouterRequestToRequestData.pagesRouterRequestToRequestData(req) });
			isolationScope.setTransactionName(`${reqMethod}${parameterizedRoute}`);
			const activeSpan = (0, _bugtrack_core.getActiveSpan)();
			const rootSpan = activeSpan ? (0, _bugtrack_core.getRootSpan)(activeSpan) : void 0;
			if (rootSpan) {
				(0, _bugtrack_core.setCapturedScopesOnSpan)(rootSpan, (0, _bugtrack_core.getCurrentScope)(), isolationScope);
				rootSpan.setAttribute(require_span_attributes_with_logic_attached.TRANSACTION_ATTR_BUGTRACK_ROUTE_BACKFILL, parameterizedRoute);
			}
			try {
				const result = await wrappingTarget.apply(thisArg, args);
				require_responseEnd.waitUntil(require_responseEnd.flushSafelyWithTimeout());
				return result;
			} catch (e) {
				const objectifiedErr = (0, _bugtrack_core.objectify)(e);
				(0, _bugtrack_core.captureException)(objectifiedErr, { mechanism: {
					type: "auto.http.nextjs.api_handler",
					handled: false,
					data: {
						wrapped_handler: wrappingTarget.name,
						function: "withBugTrack"
					}
				} });
				await require_responseEnd.flushSafelyWithTimeout();
				throw objectifiedErr;
			}
		});
	} });
}
exports.wrapApiHandlerWithBugTrack = wrapApiHandlerWithBugTrack;

//# sourceMappingURL=wrapApiHandlerWithBugTrack.js.map