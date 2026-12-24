let _bugtrack_core = require("@bugtrack/core");
const require_middleware = require("./middleware.js");
let _bugtrack_conventions_attributes = require("@bugtrack/conventions/attributes");
let _bugtrack_conventions_op = require("@bugtrack/conventions/op");
// src/server/globalMiddleware.ts
function createBugTrackMiddlewareHandler(mechanismType) {
	return async function bugtrackMiddlewareHandler({ next }) {
		try {
			return await next();
		} catch (e) {
			(0, _bugtrack_core.captureException)(e, { mechanism: {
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
		const client = (0, _bugtrack_core.getClient)();
		const hasSpanStreaming = !!client && (0, _bugtrack_core.hasSpanStreamingEnabled)(client);
		return (0, _bugtrack_core.startSpan)({
			name: hasSpanStreaming ? functionName : description,
			attributes: {
				[_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: "auto.function.tanstackstart.server",
				[_bugtrack_conventions_attributes.BUGTRACK_OP]: _bugtrack_conventions_op.FUNCTION,
				[_bugtrack_conventions_attributes.CODE_FUNCTION_NAME]: functionName,
				[_bugtrack_conventions_attributes.HTTP_REQUEST_METHOD]: method,
				...hasSpanStreaming && { [_bugtrack_conventions_attributes.BUGTRACK_DESCRIPTION]: description },
				...serverFnMeta?.filename && { [_bugtrack_conventions_attributes.CODE_FILE_PATH]: serverFnMeta.filename }
			}
		}, async () => {
			try {
				return await next();
			} catch (e) {
				(0, _bugtrack_core.captureException)(e, { mechanism: {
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
(0, _bugtrack_core.addNonEnumerableProperty)(bugtrackGlobalRequestMiddleware, require_middleware.BUGTRACK_INTERNAL, true);
(0, _bugtrack_core.addNonEnumerableProperty)(bugtrackGlobalFunctionMiddleware, require_middleware.BUGTRACK_INTERNAL, true);
exports.bugtrackGlobalFunctionMiddleware = bugtrackGlobalFunctionMiddleware;
exports.bugtrackGlobalRequestMiddleware = bugtrackGlobalRequestMiddleware;

//# sourceMappingURL=globalMiddleware.js.map