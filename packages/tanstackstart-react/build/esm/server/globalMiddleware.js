import { addNonEnumerableProperty, captureException, getClient, hasSpanStreamingEnabled, startSpan } from "@bugtrack/core";
import { BUGTRACK_INTERNAL } from "./middleware.js";
import { BUGTRACK_DESCRIPTION, BUGTRACK_OP, BUGTRACK_ORIGIN, CODE_FILE_PATH, CODE_FUNCTION_NAME, HTTP_REQUEST_METHOD } from "@bugtrack/conventions/attributes";
import { FUNCTION } from "@bugtrack/conventions/op";
// src/server/globalMiddleware.ts
function createBugTrackMiddlewareHandler(mechanismType) {
	return async function bugtrackMiddlewareHandler({ next }) {
		try {
			return await next();
		} catch (e) {
			captureException(e, { mechanism: {
				type: mechanismType,
				handled: false
			} });
			throw e;
		}
	};
}
function createBugTrackFunctionMiddlewareHandler(mechanismType) {
	return function bugtrackFunctionMiddlewareHandler({ next, serverFnMeta, method = "GET" }) {
		const functionName = serverFnMeta?.name || "serverFn";
		const description = `${method} /_serverFn/${functionName}`;
		const client = getClient();
		const hasSpanStreaming = !!client && hasSpanStreamingEnabled(client);
		return startSpan({
			name: hasSpanStreaming ? functionName : description,
			attributes: {
				[BUGTRACK_ORIGIN]: "auto.function.tanstackstart.server",
				[BUGTRACK_OP]: FUNCTION,
				[CODE_FUNCTION_NAME]: functionName,
				[HTTP_REQUEST_METHOD]: method,
				...hasSpanStreaming && { [BUGTRACK_DESCRIPTION]: description },
				...serverFnMeta?.filename && { [CODE_FILE_PATH]: serverFnMeta.filename }
			}
		}, async () => {
			try {
				return await next();
			} catch (e) {
				captureException(e, { mechanism: {
					type: mechanismType,
					handled: false
				} });
				throw e;
			}
		});
	};
}
/**
* Global request middleware that captures errors from API route requests.
* Should be added as the first entry in the `requestMiddleware` array of `createStart()`.
*/
const bugtrackGlobalRequestMiddleware = {
	"~types": void 0,
	_types: void 0,
	options: { server: createBugTrackMiddlewareHandler("auto.middleware.tanstackstart.request") }
};
/**
* Global function middleware that creates a span for each server function invocation and captures its errors.
* Should be added as the first entry in the `functionMiddleware` array of `createStart()`.
*/
const bugtrackGlobalFunctionMiddleware = {
	"~types": void 0,
	_types: void 0,
	options: { server: createBugTrackFunctionMiddlewareHandler("auto.middleware.tanstackstart.server_function") }
};
addNonEnumerableProperty(bugtrackGlobalRequestMiddleware, BUGTRACK_INTERNAL, true);
addNonEnumerableProperty(bugtrackGlobalFunctionMiddleware, BUGTRACK_INTERNAL, true);
export { bugtrackGlobalFunctionMiddleware, bugtrackGlobalRequestMiddleware };

//# sourceMappingURL=globalMiddleware.js.map