import { BUGTRACK_DESCRIPTION, BUGTRACK_OP, BUGTRACK_ORIGIN, BUGTRACK_SEGMENT_NAME_SOURCE, CODE_FUNCTION_NAME, HTTP_REQUEST_METHOD, HTTP_ROUTE, URL_FULL, URL_PATH } from "@bugtrack/conventions/attributes";
import { FUNCTION, HTTP_SERVER, MIDDLEWARE } from "@bugtrack/conventions/op";
import { HTTP_SPAN_NAME_FALLBACK, SPAN_STATUS_ERROR, debug, filterCollectedUrl, getActiveSpan, getClient, getCurrentScope, getRootSpan, hasSpanStreamingEnabled, startSpan, updateSpanName } from "@bugtrack/core";
import { flushIfServerless } from "@bugtrack/core/server";
import { DEBUG_BUILD } from "../common/debug-build.js";
import { captureInstrumentationError, getPathFromRequest, getPattern, normalizeRoutePath } from "../common/utils.js";
import { getMiddlewareName } from "./serverBuild.js";
import { isInstrumentationApiUsed, markInstrumentationApiUsed } from "./serverGlobals.js";
// src/server/createServerInstrumentation.ts
const middlewareCountersByRootSpan = /* @__PURE__ */ new WeakMap();
/**
* Creates a BugTrack server instrumentation for React Router's instrumentation API.
*/
function createBugTrackServerInstrumentation(options = {}) {
	const { captureErrors = true } = options;
	DEBUG_BUILD && debug.log("React Router server instrumentation created.");
	return {
		handler(handler) {
			markInstrumentationApiUsed();
			handler.instrument({ async request(handleRequest, info) {
				const pathname = getPathFromRequest(info.request);
				const activeSpan = getActiveSpan();
				const existingRootSpan = activeSpan ? getRootSpan(activeSpan) : void 0;
				const client = getClient();
				const unparameterizedName = client && hasSpanStreamingEnabled(client) ? info.request.method?.toUpperCase() || HTTP_SPAN_NAME_FALLBACK : `${info.request.method} ${pathname}`;
				if (existingRootSpan) {
					updateSpanName(existingRootSpan, unparameterizedName);
					existingRootSpan.setAttributes({
						[BUGTRACK_OP]: HTTP_SERVER,
						[BUGTRACK_ORIGIN]: "auto.http.react_router.instrumentation_api",
						[BUGTRACK_SEGMENT_NAME_SOURCE]: "url",
						[URL_FULL]: filterCollectedUrl(info.request.url),
						[URL_PATH]: pathname
					});
					try {
						const result = await handleRequest();
						if (result.status === "error" && result.error instanceof Error) {
							existingRootSpan.setStatus({
								code: SPAN_STATUS_ERROR,
								message: "internal_error"
							});
							captureInstrumentationError(result, captureErrors, "react_router.request_handler", {
								[HTTP_REQUEST_METHOD]: info.request.method,
								[URL_FULL]: pathname
							});
						}
					} finally {
						await flushIfServerless();
					}
				} else await startSpan({
					name: unparameterizedName,
					attributes: {
						[BUGTRACK_OP]: HTTP_SERVER,
						[BUGTRACK_ORIGIN]: "auto.http.react_router.instrumentation_api",
						[BUGTRACK_SEGMENT_NAME_SOURCE]: "url",
						[HTTP_REQUEST_METHOD]: info.request.method,
						[URL_PATH]: pathname,
						[URL_FULL]: filterCollectedUrl(info.request.url)
					}
				}, async (span) => {
					try {
						const result = await handleRequest();
						if (result.status === "error" && result.error instanceof Error) {
							span.setStatus({
								code: SPAN_STATUS_ERROR,
								message: "internal_error"
							});
							captureInstrumentationError(result, captureErrors, "react_router.request_handler", {
								[HTTP_REQUEST_METHOD]: info.request.method,
								[URL_FULL]: pathname
							});
						}
					} finally {
						await flushIfServerless();
					}
				});
			} });
		},
		route(route) {
			markInstrumentationApiUsed();
			const routeId = route.id;
			route.instrument({
				async loader(callLoader, info) {
					const urlPath = getPathFromRequest(info.request);
					const pattern = getPattern(info);
					const routePattern = normalizeRoutePath(pattern) || urlPath;
					updateRootSpanWithRoute(info.request.method, pattern, urlPath);
					const client = getClient();
					const hasSpanStreaming = !!client && hasSpanStreamingEnabled(client);
					await startSpan({
						name: hasSpanStreaming ? "loader" : routePattern,
						attributes: {
							[BUGTRACK_OP]: FUNCTION,
							[CODE_FUNCTION_NAME]: "loader",
							[BUGTRACK_ORIGIN]: "auto.function.react_router.instrumentation_api",
							...hasSpanStreaming && { [BUGTRACK_DESCRIPTION]: routePattern }
						}
					}, async (span) => {
						const result = await callLoader();
						if (result.status === "error" && result.error instanceof Error) {
							span.setStatus({
								code: SPAN_STATUS_ERROR,
								message: "internal_error"
							});
							captureInstrumentationError(result, captureErrors, "react_router.loader", {
								[HTTP_REQUEST_METHOD]: info.request.method,
								[URL_FULL]: urlPath
							});
						}
					});
				},
				async action(callAction, info) {
					const urlPath = getPathFromRequest(info.request);
					const pattern = getPattern(info);
					const routePattern = normalizeRoutePath(pattern) || urlPath;
					updateRootSpanWithRoute(info.request.method, pattern, urlPath);
					const client = getClient();
					const hasSpanStreaming = !!client && hasSpanStreamingEnabled(client);
					await startSpan({
						name: hasSpanStreaming ? "action" : routePattern,
						attributes: {
							[BUGTRACK_OP]: FUNCTION,
							[CODE_FUNCTION_NAME]: "action",
							[BUGTRACK_ORIGIN]: "auto.function.react_router.instrumentation_api",
							...hasSpanStreaming && { [BUGTRACK_DESCRIPTION]: routePattern }
						}
					}, async (span) => {
						const result = await callAction();
						if (result.status === "error" && result.error instanceof Error) {
							span.setStatus({
								code: SPAN_STATUS_ERROR,
								message: "internal_error"
							});
							captureInstrumentationError(result, captureErrors, "react_router.action", {
								[HTTP_REQUEST_METHOD]: info.request.method,
								[URL_FULL]: urlPath
							});
						}
					});
				},
				async middleware(callMiddleware, info) {
					const urlPath = getPathFromRequest(info.request);
					const pattern = getPattern(info);
					const routePattern = normalizeRoutePath(pattern) || urlPath;
					updateRootSpanWithRoute(info.request.method, pattern, urlPath);
					const activeSpan = getActiveSpan();
					const rootSpan = activeSpan ? getRootSpan(activeSpan) : void 0;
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
					const middlewareName = getMiddlewareName(routeId, middlewareIndex);
					await startSpan({
						name: `middleware ${middlewareName || routeId}`,
						attributes: {
							[BUGTRACK_OP]: MIDDLEWARE,
							[CODE_FUNCTION_NAME]: "middleware",
							[BUGTRACK_ORIGIN]: "auto.function.react_router.instrumentation_api",
							"react_router.route.id": routeId,
							[HTTP_ROUTE]: routePattern,
							"react_router.middleware.name": middlewareName,
							"react_router.middleware.index": middlewareIndex
						}
					}, async (span) => {
						const result = await callMiddleware();
						if (result.status === "error" && result.error instanceof Error) {
							span.setStatus({
								code: SPAN_STATUS_ERROR,
								message: "internal_error"
							});
							captureInstrumentationError(result, captureErrors, "react_router.middleware", {
								[HTTP_REQUEST_METHOD]: info.request.method,
								[URL_FULL]: urlPath
							});
						}
					});
				},
				async lazy(callLazy) {
					await startSpan({
						name: "Lazy Route Load",
						attributes: {
							[BUGTRACK_OP]: FUNCTION,
							[CODE_FUNCTION_NAME]: "lazy",
							[BUGTRACK_ORIGIN]: "auto.function.react_router.instrumentation_api"
						}
					}, async (span) => {
						const result = await callLazy();
						if (result.status === "error" && result.error instanceof Error) {
							span.setStatus({
								code: SPAN_STATUS_ERROR,
								message: "internal_error"
							});
							captureInstrumentationError(result, captureErrors, "react_router.lazy", {});
						}
					});
				}
			});
		}
	};
}
function updateRootSpanWithRoute(method, pattern, urlPath) {
	const activeSpan = getActiveSpan();
	if (!activeSpan) return;
	const rootSpan = getRootSpan(activeSpan);
	if (!rootSpan) return;
	if (!urlPath || urlPath === "<unknown>") {
		DEBUG_BUILD && debug.warn("Cannot update span with invalid URL path:", urlPath);
		return;
	}
	const hasPattern = !!pattern;
	const routeName = hasPattern ? normalizeRoutePath(pattern) || urlPath : urlPath;
	const transactionName = `${method} ${routeName}`;
	const client = getClient();
	const isUnparameterizedStreamedSpan = !hasPattern && !!client && hasSpanStreamingEnabled(client);
	updateSpanName(rootSpan, isUnparameterizedStreamedSpan ? method.toUpperCase() || HTTP_SPAN_NAME_FALLBACK : transactionName);
	rootSpan.setAttributes({
		[HTTP_ROUTE]: routeName,
		[BUGTRACK_SEGMENT_NAME_SOURCE]: hasPattern ? "route" : "url"
	});
	getCurrentScope().setTransactionName(transactionName);
}
export { createBugTrackServerInstrumentation, isInstrumentationApiUsed };

//# sourceMappingURL=createServerInstrumentation.js.map