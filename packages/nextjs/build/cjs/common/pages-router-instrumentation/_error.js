let _bugtrack_core = require("@bugtrack/core");
const require_responseEnd = require("../utils/responseEnd.js");
const require_pagesRouterRequestToRequestData = require("../utils/pagesRouterRequestToRequestData.js");
// src/common/pages-router-instrumentation/_error.ts
/**
* Capture the exception passed by nextjs to the `_error` page, adding context data as appropriate.
*
* This will not capture the exception if the status code is < 500 or if the pathname is not provided and will thus not return an event ID.
*
* @param contextOrProps The data passed to either `getInitialProps` or `render` by nextjs
* @returns The BugTrack event ID, or `undefined` if no event was captured
*/
async function captureUnderscoreErrorException(contextOrProps) {
	const { req, res, err } = contextOrProps;
	const statusCode = res?.statusCode || contextOrProps.statusCode;
	if (statusCode && statusCode < 500) return;
	if (!contextOrProps.pathname) return;
	if (err && (0, _bugtrack_core.isAlreadyCaptured)(err)) {
		require_responseEnd.waitUntil(require_responseEnd.flushSafelyWithTimeout());
		const storedEventId = typeof err === "object" ? err.__bugtrack_event_id__ : void 0;
		if (typeof storedEventId === "string") {
			(0, _bugtrack_core.getIsolationScope)().setLastEventId(storedEventId);
			return storedEventId;
		}
		return (0, _bugtrack_core.getIsolationScope)().lastEventId();
	}
	const eventId = (0, _bugtrack_core.withScope)((scope) => {
		if (req) {
			const normalizedRequest = require_pagesRouterRequestToRequestData.pagesRouterRequestToRequestData(req);
			scope.setSDKProcessingMetadata({ normalizedRequest });
		}
		return (0, _bugtrack_core.captureException)(err || `_error.js called with falsy error (${err})`, { mechanism: {
			type: "auto.function.nextjs.underscore_error",
			handled: false,
			data: { function: "_error.getInitialProps" }
		} });
	});
	require_responseEnd.waitUntil(require_responseEnd.flushSafelyWithTimeout());
	return eventId;
}
exports.captureUnderscoreErrorException = captureUnderscoreErrorException;

//# sourceMappingURL=_error.js.map