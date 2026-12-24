let _bugtrack_core = require("@bugtrack/core");
const require_nextNavigationErrorUtils = require("./nextNavigationErrorUtils.js");
const require_responseEnd = require("./utils/responseEnd.js");
// src/common/wrapGenerationFunctionWithBugTrack.ts
/**
* Wraps a generation function (e.g. generateMetadata) with BugTrack error instrumentation.
*/
function wrapGenerationFunctionWithBugTrack(generationFunction, context) {
	return new Proxy(generationFunction, { apply: (originalFunction, thisArg, args) => {
		const isolationScope = (0, _bugtrack_core.getIsolationScope)();
		let headers = void 0;
		try {
			headers = context.requestAsyncStorage?.getStore()?.headers;
		} catch {}
		const headersDict = headers ? (0, _bugtrack_core.winterCGHeadersToDict)(headers) : void 0;
		isolationScope.setSDKProcessingMetadata({ normalizedRequest: { headers: headersDict } });
		return (0, _bugtrack_core.handleCallbackErrors)(() => originalFunction.apply(thisArg, args), (error) => {
			const span = (0, _bugtrack_core.getActiveSpan)();
			const { componentRoute, componentType, generationFunctionIdentifier } = context;
			isolationScope.setTransactionName(`${componentType}.${generationFunctionIdentifier} (${componentRoute})`);
			if (require_nextNavigationErrorUtils.isNotFoundNavigationError(error)) {
				span?.setStatus({
					code: _bugtrack_core.SPAN_STATUS_ERROR,
					message: "not_found"
				});
				return;
			}
			const authInterruptStatusCode = require_nextNavigationErrorUtils.getAuthInterruptStatusCode(error);
			if (authInterruptStatusCode) {
				span?.setStatus((0, _bugtrack_core.getSpanStatusFromHttpCode)(authInterruptStatusCode));
				return;
			}
			if (require_nextNavigationErrorUtils.isRedirectNavigationError(error)) {
				span?.setStatus({ code: _bugtrack_core.SPAN_STATUS_OK });
				return;
			}
			if (require_nextNavigationErrorUtils.isPrerenderControlFlowError(error)) return;
			span?.setStatus({
				code: _bugtrack_core.SPAN_STATUS_ERROR,
				message: "internal_error"
			});
			(0, _bugtrack_core.captureException)(error, { mechanism: {
				handled: false,
				type: "auto.function.nextjs.generation_function",
				data: { function: generationFunctionIdentifier }
			} });
		}, () => {
			require_responseEnd.waitUntil(require_responseEnd.flushSafelyWithTimeout());
		});
	} });
}
exports.wrapGenerationFunctionWithBugTrack = wrapGenerationFunctionWithBugTrack;

//# sourceMappingURL=wrapGenerationFunctionWithBugTrack.js.map