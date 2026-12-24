import { captureException, getClient, stripUrlQueryAndFragment, withScope } from "@bugtrack/core";
import { flushIfServerless } from "@bugtrack/core/server";
import { extractErrorContext, getEventRequestInfo, isExpectedHttpError } from "../utils.js";
// src/runtime/hooks/captureErrorHook.ts
/**
* Returns the status code of an error thrown by h3, or `undefined` for any other error.
*
* Mirrors each h3 major's own `isError` instead of importing h3: an `h3` import puts this module
* behind Nuxt 5's transitional Nitro v2 compatibility layer, and `nitro/h3` does not resolve on Nuxt 3/4.
* h3 v2 (Nitro v3) recognizes its errors by name and stores the code on
* `status`, h3 v1 (Nitro v2) by a static flag on the class and on `statusCode`.
*/
function getH3ErrorStatusCode(error) {
	if (!(error.name === "HTTPError" || error.constructor?.__h3_error__ === true)) return;
	const { status, statusCode } = error;
	return status ?? statusCode;
}
/**
*  Hook that can be added in a Nitro plugin. It captures an error and sends it to BugTrack.
*/
async function bugtrackCaptureErrorHook(error, errorContext) {
	const bugtrackClientOptions = getClient()?.getOptions();
	if (bugtrackClientOptions && "enableNitroErrorHandler" in bugtrackClientOptions && bugtrackClientOptions.enableNitroErrorHandler === false) return;
	if (getH3ErrorStatusCode(error) !== void 0) {
		if (isExpectedHttpError(error)) return;
		if ("cause" in error && typeof error.cause === "object" && error.cause !== null && "__bugtrack_captured__" in error.cause) return;
	}
	const { method = "", path = "" } = getEventRequestInfo(errorContext.event);
	const pathname = stripUrlQueryAndFragment(path);
	const structuredContext = extractErrorContext(errorContext);
	withScope((scope) => {
		if (pathname) scope.setTransactionName(`${method} ${pathname}`);
		captureException(error, {
			captureContext: { contexts: { nuxt: structuredContext } },
			mechanism: {
				handled: false,
				type: "auto.function.nuxt.nitro"
			}
		});
	});
	await flushIfServerless();
}
export { bugtrackCaptureErrorHook };
