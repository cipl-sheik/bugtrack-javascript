import { captureException, getIsolationScope, isAlreadyCaptured, withScope } from "@bugtrack/core";
import { flushSafelyWithTimeout, waitUntil } from "../utils/responseEnd.js";
import { pagesRouterRequestToRequestData } from "../utils/pagesRouterRequestToRequestData.js";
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
	if (err && isAlreadyCaptured(err)) {
		waitUntil(flushSafelyWithTimeout());
		const storedEventId = typeof err === "object" ? err.__bugtrack_event_id__ : void 0;
		if (typeof storedEventId === "string") {
			getIsolationScope().setLastEventId(storedEventId);
			return storedEventId;
		}
		return getIsolationScope().lastEventId();
	}
	const eventId = withScope((scope) => {
		if (req) {
			const normalizedRequest = pagesRouterRequestToRequestData(req);
			scope.setSDKProcessingMetadata({ normalizedRequest });
		}
		return captureException(err || `_error.js called with falsy error (${err})`, { mechanism: {
			type: "auto.function.nextjs.underscore_error",
			handled: false,
			data: { function: "_error.getInitialProps" }
		} });
	});
	waitUntil(flushSafelyWithTimeout());
	return eventId;
}
export { captureUnderscoreErrorException };

//# sourceMappingURL=_error.js.map