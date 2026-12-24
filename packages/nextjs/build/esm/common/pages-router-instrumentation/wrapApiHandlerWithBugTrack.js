import { captureException, debug, getActiveSpan, getCurrentScope, getRootSpan, objectify, setCapturedScopesOnSpan, withIsolationScope } from "@bugtrack/core";
import { TRANSACTION_ATTR_BUGTRACK_ROUTE_BACKFILL } from "../span-attributes-with-logic-attached.js";
import { pagesRouterRequestToRequestData } from "../utils/pagesRouterRequestToRequestData.js";
import { flushSafelyWithTimeout, waitUntil } from "../utils/responseEnd.js";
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
			debug.log(`Wrapped API handler on route "${parameterizedRoute}" was not passed a request object. Will not instrument.`);
			return wrappingTarget.apply(thisArg, args);
		} else if (!res) {
			debug.log(`Wrapped API handler on route "${parameterizedRoute}" was not passed a response object. Will not instrument.`);
			return wrappingTarget.apply(thisArg, args);
		}
		if (req.__withBugTrack_applied__) return wrappingTarget.apply(thisArg, args);
		req.__withBugTrack_applied__ = true;
		return withIsolationScope(async (isolationScope) => {
			const reqMethod = `${(req.method || "GET").toUpperCase()} `;
			isolationScope.setSDKProcessingMetadata({ normalizedRequest: pagesRouterRequestToRequestData(req) });
			isolationScope.setTransactionName(`${reqMethod}${parameterizedRoute}`);
			const activeSpan = getActiveSpan();
			const rootSpan = activeSpan ? getRootSpan(activeSpan) : void 0;
			if (rootSpan) {
				setCapturedScopesOnSpan(rootSpan, getCurrentScope(), isolationScope);
				rootSpan.setAttribute(TRANSACTION_ATTR_BUGTRACK_ROUTE_BACKFILL, parameterizedRoute);
			}
			try {
				const result = await wrappingTarget.apply(thisArg, args);
				waitUntil(flushSafelyWithTimeout());
				return result;
			} catch (e) {
				const objectifiedErr = objectify(e);
				captureException(objectifiedErr, { mechanism: {
					type: "auto.http.nextjs.api_handler",
					handled: false,
					data: {
						wrapped_handler: wrappingTarget.name,
						function: "withBugTrack"
					}
				} });
				await flushSafelyWithTimeout();
				throw objectifiedErr;
			}
		});
	} });
}
export { wrapApiHandlerWithBugTrack };

//# sourceMappingURL=wrapApiHandlerWithBugTrack.js.map