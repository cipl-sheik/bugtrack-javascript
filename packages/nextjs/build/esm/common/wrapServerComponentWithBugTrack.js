import { SPAN_STATUS_ERROR, SPAN_STATUS_OK, captureException, getActiveSpan, getIsolationScope, getSpanStatusFromHttpCode, handleCallbackErrors, winterCGHeadersToDict } from "@bugtrack/core";
import { getAuthInterruptStatusCode, isNotFoundNavigationError, isPrerenderControlFlowError, isRedirectNavigationError } from "./nextNavigationErrorUtils.js";
import { flushSafelyWithTimeout, waitUntil } from "./utils/responseEnd.js";
// src/common/wrapServerComponentWithBugTrack.ts
/**
* Wraps an `app` directory server component with BugTrack error instrumentation.
*/
function wrapServerComponentWithBugTrack(appDirComponent, context) {
	return new Proxy(appDirComponent, { apply: (originalFunction, thisArg, args) => {
		const isolationScope = getIsolationScope();
		const headersDict = context.headers ? winterCGHeadersToDict(context.headers) : void 0;
		isolationScope.setSDKProcessingMetadata({ normalizedRequest: { headers: headersDict } });
		return handleCallbackErrors(() => originalFunction.apply(thisArg, args), (error) => {
			const span = getActiveSpan();
			const { componentRoute, componentType } = context;
			isolationScope.setTransactionName(`${componentType} Server Component (${componentRoute})`);
			if (isNotFoundNavigationError(error)) {
				span?.setStatus({
					code: SPAN_STATUS_ERROR,
					message: "not_found"
				});
				return;
			}
			const authInterruptStatusCode = getAuthInterruptStatusCode(error);
			if (authInterruptStatusCode) {
				span?.setStatus(getSpanStatusFromHttpCode(authInterruptStatusCode));
				return;
			}
			if (isRedirectNavigationError(error)) {
				span?.setStatus({ code: SPAN_STATUS_OK });
				return;
			}
			if (isPrerenderControlFlowError(error)) return;
			span?.setStatus({
				code: SPAN_STATUS_ERROR,
				message: "internal_error"
			});
			captureException(error, { mechanism: {
				handled: false,
				type: "auto.function.nextjs.server_component"
			} });
		}, () => {
			waitUntil(flushSafelyWithTimeout());
		});
	} });
}
export { wrapServerComponentWithBugTrack };

//# sourceMappingURL=wrapServerComponentWithBugTrack.js.map