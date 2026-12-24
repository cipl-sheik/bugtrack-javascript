let _bugtrack_conventions_attributes = require("@bugtrack/conventions/attributes");
let _bugtrack_conventions_op = require("@bugtrack/conventions/op");
let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_core_server = require("@bugtrack/core/server");
const require_debug_build = require("../common/debug-build.js");
const require_utils = require("../common/utils.js");
const require_serverBuild = require("./serverBuild.js");
const require_serverGlobals = require("./serverGlobals.js");
// src/server/createServerInstrumentation.ts
const middlewareCountersByRootSpan = /* @__PURE__ */ new WeakMap();
/**
* Creates a BugTrack server instrumentation for React Router's instrumentation API.
*/
function createBugTrackServerInstrumentation(options = {}) {
	const { captureErrors = true } = options;
	require_debug_build.DEBUG_BUILD && _bugtrack_core.debug.log("React Router server instrumentation created.");
	return {
		handler(handler) {
			require_serverGlobals.markInstrumentationApiUsed();
			handler.instrument({ async request(handleRequest, info) {
				const pathname = require_utils.getPathFromRequest(info.request);
				const activeSpan = (0, _bugtrack_core.getActiveSpan)();
				const existingRootSpan = activeSpan ? (0, _bugtrack_core.getRootSpan)(activeSpan) : void 0;
				const client = (0, _bugtrack_core.getClient)();
				const unparameterizedName = client && (0, _bugtrack_core.hasSpanStreamingEnabled)(client) ? info.request.method?.toUpperCase() || _bugtrack_core.HTTP_SPAN_NAME_FALLBACK : `${info.request.method} ${pathname}`;
				if (existingRootSpan) {
					(0, _bugtrack_core.updateSpanName)(existingRootSpan, unparameterizedName);
					existingRootSpan.setAttributes({
						[_bugtrack_conventions_attributes.BUGTRACK_OP]: _bugtrack_conventions_op.HTTP_SERVER,
						[_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: "auto.http.react_router.instrumentation_api",
						[_bugtrack_conventions_attributes.BUGTRACK_SEGMENT_NAME_SOURCE]: "url",
						[_bugtrack_conventions_attributes.URL_FULL]: (0, _bugtrack_core.filterCollectedUrl)(info.request.url),
						[_bugtrack_conventions_attributes.URL_PATH]: pathname
					});
					try {
						const result = await handleRequest();
						if (result.status === "error" && result.error instanceof Error) {
							existingRootSpan.setStatus({
								code: _bugtrack_core.SPAN_STATUS_ERROR,
								message: "internal_error"
							});
							require_utils.captureInstrumentationError(result, captureErrors, "react_router.request_handler", {
								[_bugtrack_conventions_attributes.HTTP_REQUEST_METHOD]: info.request.method,
								[_bugtrack_conventions_attributes.URL_FULL]: pathname
							});
						}
					} finally {
						await (0, _bugtrack_core_server.flushIfServerless)();
					}
				} else await (0, _bugtrack_core.startSpan)({
					name: unparameterizedName,
					attributes: {
						[_bugtrack_conventions_attributes.BUGTRACK_OP]: _bugtrack_conventions_op.HTTP_SERVER,
						[_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: "auto.http.react_router.instrumentation_api",
						[_bugtrack_conventions_attributes.BUGTRACK_SEGMENT_NAME_SOURCE]: "url",
						[_bugtrack_conventions_attributes.HTTP_REQUEST_METHOD]: info.request.method,
						[_bugtrack_conventions_attributes.URL_PATH]: pathname,
						[_bugtrack_conventions_attributes.URL_FULL]: (0, _bugtrack_core.filterCollectedUrl)(info.request.url)
					}
				}, async (span) => {
					try {
						const result = await handleRequest();
						if (result.status === "error" && result.error instanceof Error) {
							span.setStatus({
								code: _bugtrack_core.SPAN_STATUS_ERROR,
								message: "internal_error"
							});
							require_utils.captureInstrumentationError(result, captureErrors, "react_router.request_handler", {
								[_bugtrack_conventions_attributes.HTTP_REQUEST_METHOD]: info.request.method,
								[_bugtrack_conventions_attributes.URL_FULL]: pathname
							});
						}
					} finally {
						await (0, _bugtrack_core_server.flushIfServerless)();
					}
				});
			} });
		},
		route(route) {
			require_serverGlobals.markInstrumentationApiUsed();
			const routeId = route.id;
			route.instrument({
				async loader(callLoader, info) {
					const urlPath = require_utils.getPathFromRequest(info.request);
					const pattern = require_utils.getPattern(info);
					const routePattern = require_utils.normalizeRoutePath(pattern) || urlPath;
					updateRootSpanWithRoute(info.request.method, pattern, urlPath);
					const client = (0, _bugtrack_core.getClient)();
					const hasSpanStreaming = !!client && (0, _bugtrack_core.hasSpanStreamingEnabled)(client);
					await (0, _bugtrack_core.startSpan)({
						name: hasSpanStreaming ? "loader" : routePattern,
						attributes: {
							[_bugtrack_conventions_attributes.BUGTRACK_OP]: _bugtrack_conventions_op.FUNCTION,
							[_bugtrack_conventions_attributes.CODE_FUNCTION_NAME]: "loader",
							[_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: "auto.function.react_router.instrumentation_api",
							...hasSpanStreaming && { [_bugtrack_conventions_attributes.BUGTRACK_DESCRIPTION]: routePattern }
						}
					}, async (span) => {
						const result = await callLoader();
						if (result.status === "error" && result.error instanceof Error) {
							span.setStatus({
								code: _bugtrack_core.SPAN_STATUS_ERROR,
								message: "internal_error"
							});
							require_utils.captureInstrumentationError(result, captureErrors, "react_router.loader", {
								[_bugtrack_conventions_attributes.HTTP_REQUEST_METHOD]: info.request.method,
								[_bugtrack_conventions_attributes.URL_FULL]: urlPath
							});
						}
					});
				},
				async action(callAction, info) {
					const urlPath = require_utils.getPathFromRequest(info.request);
					const pattern = require_utils.getPattern(info);
					const routePattern = require_utils.normalizeRoutePath(pattern) || urlPath;
					updateRootSpanWithRoute(info.request.method, pattern, urlPath);
					const client = (0, _bugtrack_core.getClient)();
					const hasSpanStreaming = !!client && (0, _bugtrack_core.hasSpanStreamingEnabled)(client);
					await (0, _bugtrack_core.startSpan)({
						name: hasSpanStreaming ? "action" : routePattern,
						attributes: {
							[_bugtrack_conventions_attributes.BUGTRACK_OP]: _bugtrack_conventions_op.FUNCTION,
							[_bugtrack_conventions_attributes.CODE_FUNCTION_NAME]: "action",
							[_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: "auto.function.react_router.instrumentation_api",
							...hasSpanStreaming && { [_bugtrack_conventions_attributes.BUGTRACK_DESCRIPTION]: routePattern }
						}
					}, async (span) => {
						const result = await callAction();
						if (result.status === "error" && result.error instanceof Error) {
							span.setStatus({
								code: _bugtrack_core.SPAN_STATUS_ERROR,
								message: "internal_error"
							});
							require_utils.captureInstrumentationError(result, captureErrors, "react_router.action", {
								[_bugtrack_conventions_attributes.HTTP_REQUEST_METHOD]: info.request.method,
								[_bugtrack_conventions_attributes.URL_FULL]: urlPath
							});
						}
					});
				},
				async middleware(callMiddleware, info) {
					const urlPath = require_utils.getPathFromRequest(info.request);
					const pattern = require_utils.getPattern(info);
					const routePattern = require_utils.normalizeRoutePath(pattern) || urlPath;
					updateRootSpanWithRoute(info.request.method, pattern, urlPath);
					const activeSpan = (0, _bugtrack_core.getActiveSpan)();
					const rootSpan = activeSpan ? (0, _bugtrack_core.getRootSpan)(activeSpan) : void 0;
					let middlewareIndex = 0;
					if (rootSpan) {
						let counters = middlewareCountersByRootSpan.get(rootSpan);
						if (!counters) {
							counters = {};
							middlewareCountersByRootSpan.set(rootSpan, counters);
						}
						middlewareIndex = counters[routeId] ?? 0;
						counters[routeId] = middlewareIndex + 1;
					}
					const middlewareName = require_serverBuild.getMiddlewareName(routeId, middlewareIndex);
					await (0, _bugtrack_core.startSpan)({
						name: `middleware ${middlewareName || routeId}`,
						attributes: {
							[_bugtrack_conventions_attributes.BUGTRACK_OP]: _bugtrack_conventions_op.MIDDLEWARE,
							[_bugtrack_conventions_attributes.CODE_FUNCTION_NAME]: "middleware",
							[_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: "auto.function.react_router.instrumentation_api",
							"react_router.route.id": routeId,
							[_bugtrack_conventions_attributes.HTTP_ROUTE]: routePattern,
							"react_router.middleware.name": middlewareName,
							"react_router.middleware.index": middlewareIndex
						}
					}, async (span) => {
						const result = await callMiddleware();
						if (result.status === "error" && result.error instanceof Error) {
							span.setStatus({
								code: _bugtrack_core.SPAN_STATUS_ERROR,
								message: "internal_error"
							});
							require_utils.captureInstrumentationError(result, captureErrors, "react_router.middleware", {
								[_bugtrack_conventions_attributes.HTTP_REQUEST_METHOD]: info.request.method,
								[_bugtrack_conventions_attributes.URL_FULL]: urlPath
							});
						}
					});
				},
				async lazy(callLazy) {
					await (0, _bugtrack_core.startSpan)({
						name: "Lazy Route Load",
						attributes: {
							[_bugtrack_conventions_attributes.BUGTRACK_OP]: _bugtrack_conventions_op.FUNCTION,
							[_bugtrack_conventions_attributes.CODE_FUNCTION_NAME]: "lazy",
							[_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: "auto.function.react_router.instrumentation_api"
						}
					}, async (span) => {
						const result = await callLazy();
						if (result.status === "error" && result.error instanceof Error) {
							span.setStatus({
								code: _bugtrack_core.SPAN_STATUS_ERROR,
								message: "internal_error"
							});
							require_utils.captureInstrumentationError(result, captureErrors, "react_router.lazy", {});
						}
					});
				}
			});
		}
	};
}
function updateRootSpanWithRoute(method, pattern, urlPath) {
	const activeSpan = (0, _bugtrack_core.getActiveSpan)();
	if (!activeSpan) return;
	const rootSpan = (0, _bugtrack_core.getRootSpan)(activeSpan);
	if (!rootSpan) return;
	if (!urlPath || urlPath === "<unknown>") {
		require_debug_build.DEBUG_BUILD && _bugtrack_core.debug.warn("Cannot update span with invalid URL path:", urlPath);
		return;
	}
	const hasPattern = !!pattern;
	const routeName = hasPattern ? require_utils.normalizeRoutePath(pattern) || urlPath : urlPath;
	const transactionName = `${method} ${routeName}`;
	const client = (0, _bugtrack_core.getClient)();
	const isUnparameterizedStreamedSpan = !hasPattern && !!client && (0, _bugtrack_core.hasSpanStreamingEnabled)(client);
	(0, _bugtrack_core.updateSpanName)(rootSpan, isUnparameterizedStreamedSpan ? method.toUpperCase() || _bugtrack_core.HTTP_SPAN_NAME_FALLBACK : transactionName);
	rootSpan.setAttributes({
		[_bugtrack_conventions_attributes.HTTP_ROUTE]: routeName,
		[_bugtrack_conventions_attributes.BUGTRACK_SEGMENT_NAME_SOURCE]: hasPattern ? "route" : "url"
	});
	(0, _bugtrack_core.getCurrentScope)().setTransactionName(transactionName);
}
exports.createBugTrackServerInstrumentation = createBugTrackServerInstrumentation;
exports.isInstrumentationApiUsed = require_serverGlobals.isInstrumentationApiUsed;

//# sourceMappingURL=createServerInstrumentation.js.map