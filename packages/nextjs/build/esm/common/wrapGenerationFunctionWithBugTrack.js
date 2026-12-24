import { SPAN_STATUS_ERROR, SPAN_STATUS_OK, captureException, getActiveSpan, getIsolationScope, getSpanStatusFromHttpCode, handleCallbackErrors, winterCGHeadersToDict } from "@bugtrack/core";
import { getAuthInterruptStatusCode, isNotFoundNavigationError, isPrerenderControlFlowError, isRedirectNavigationError } from "./nextNavigationErrorUtils.js";
import { flushSafelyWithTimeout, waitUntil } from "./utils/responseEnd.js";
// src/common/wrapGenerationFunctionWithBugTrack.ts
/**
* Wraps a generation function (e.g. generateMetadata) with BugTrack error instrumentation.
*/
function wrapGenerationFunctionWithBugTrack(generationFunction, context) {
	return new Proxy(generationFunction, { apply: (originalFunction, thisArg, args) => {
		const isolationScope = getIsolationScope();
		let headers = void 0;
		try {
			headers = context.requestAsyncStorage?.getStore()?.headers;
		} catch {}
		const headersDict = headers ? winterCGHeadersToDict(headers) : void 0;
		isolationScope.setSDKProcessingMetadata({ normalizedRequest: { headers: headersDict } });
		return handleCallbackErrors(() => originalFunction.apply(thisArg, args), (error) => {
			const span = getActiveSpan();
			const { componentRoute, componentType, generationFunctionIdentifier } = context;
			isolationScope.setTransactionName(`${componentType}.${generationFunctionIdentifier} (${componentRoute})`);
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
				type: "auto.function.nextjs.generation_function",
				data: { function: generationFunctionIdentifier }
			} });
		}, () => {
			waitUntil(flushSafelyWithTimeout());
		});
	} });
}
export { wrapGenerationFunctionWithBugTrack };

//# sourceMappingURL=wrapGenerationFunctionWithBugTrack.js.map