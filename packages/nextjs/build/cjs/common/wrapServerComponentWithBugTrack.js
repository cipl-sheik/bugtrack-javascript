let _bugtrack_core = require("@bugtrack/core");
const require_nextNavigationErrorUtils = require("./nextNavigationErrorUtils.js");
const require_responseEnd = require("./utils/responseEnd.js");
// src/common/wrapServerComponentWithBugTrack.ts
/**
* Wraps an `app` directory server component with BugTrack error instrumentation.
*/
function wrapServerComponentWithBugTrack(appDirComponent, context) {
	return new Proxy(appDirComponent, { apply: (originalFunction, thisArg, args) => {
		const isolationScope = (0, _bugtrack_core.getIsolationScope)();
		const headersDict = context.headers ? (0, _bugtrack_core.winterCGHeadersToDict)(context.headers) : void 0;
		isolationScope.setSDKProcessingMetadata({ normalizedRequest: { headers: headersDict } });
		return (0, _bugtrack_core.handleCallbackErrors)(() => originalFunction.apply(thisArg, args), (error) => {
			const span = (0, _bugtrack_core.getActiveSpan)();
			const { componentRoute, componentType } = context;
			isolationScope.setTransactionName(`${componentType} Server Component (${componentRoute})`);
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
				type: "auto.function.nextjs.server_component"
			} });
		}, () => {
			require_responseEnd.waitUntil(require_responseEnd.flushSafelyWithTimeout());
		});
	} });
}
exports.wrapServerComponentWithBugTrack = wrapServerComponentWithBugTrack;

//# sourceMappingURL=wrapServerComponentWithBugTrack.js.map