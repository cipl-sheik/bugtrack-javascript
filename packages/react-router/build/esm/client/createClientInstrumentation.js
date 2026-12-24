import { getAbsoluteUrl, startBrowserTracingNavigationSpan } from "@bugtrack/browser";
import { GLOBAL_OBJ, NAVIGATION_SPAN_NAME_FALLBACK, SPAN_STATUS_ERROR, debug, filterCollectedUrl, getActiveSpan, getClient, getRootSpan, hasSpanStreamingEnabled, spanToJSON, updateSpanName } from "@bugtrack/core";
import { startSpan as startSpan$1 } from "@bugtrack/core/browser";
import { DEBUG_BUILD } from "../common/debug-build.js";
import { captureInstrumentationError, getPathFromRequest, getPattern, normalizeRoutePath } from "../common/utils.js";
import { finalizeNavigationSpanFromHydratedRouter, resolveNavigateAbsoluteUrl, resolveNavigateArg, updateNavigationSpanUrlFromLocation } from "./utils.js";
import { BUGTRACK_DESCRIPTION, BUGTRACK_OP, BUGTRACK_ORIGIN, BUGTRACK_SEGMENT_NAME_SOURCE, CODE_FUNCTION_NAME, HTTP_ROUTE, NAVIGATION_TYPE, URL_FULL, URL_TEMPLATE } from "@bugtrack/conventions/attributes";
import { FUNCTION, MIDDLEWARE, NAVIGATION } from "@bugtrack/conventions/op";
// src/client/createClientInstrumentation.ts
const WINDOW = GLOBAL_OBJ;
let currentNumericNavigationSpan;
const middlewareCountersMap = /* @__PURE__ */ new WeakMap();
const BUGTRACK_CLIENT_INSTRUMENTATION_FLAG = "__bugtrackReactRouterClientInstrumentationUsed";
const BUGTRACK_NAVIGATE_HOOK_INVOKED_FLAG = "__bugtrackReactRouterNavigateHookInvoked";
const BUGTRACK_POPSTATE_LISTENER_ADDED_FLAG = "__bugtrackReactRouterPopstateListenerAdded";
const GLOBAL_WITH_FLAGS = GLOBAL_OBJ;
/**
* Creates a BugTrack client instrumentation for React Router's instrumentation API.
*/
function createBugTrackClientInstrumentation(options = {}) {
	const { captureErrors = true } = options;
	DEBUG_BUILD && debug.log("React Router client instrumentation API created.");
	return {
		router(router) {
			GLOBAL_WITH_FLAGS[BUGTRACK_CLIENT_INSTRUMENTATION_FLAG] = true;
			DEBUG_BUILD && debug.log("React Router client instrumentation API router hook registered.");
			if (!GLOBAL_WITH_FLAGS[BUGTRACK_POPSTATE_LISTENER_ADDED_FLAG] && WINDOW.addEventListener) {
				GLOBAL_WITH_FLAGS[BUGTRACK_POPSTATE_LISTENER_ADDED_FLAG] = true;
				WINDOW.addEventListener("popstate", () => {
					const client = getClient();
					if (!client) {
						currentNumericNavigationSpan = void 0;
						return;
					}
					const pathname = WINDOW.location?.pathname || "/";
					if (currentNumericNavigationSpan) {
						if (currentNumericNavigationSpan.isRecording()) updateNavigationSpanUrlFromLocation(currentNumericNavigationSpan);
						currentNumericNavigationSpan = void 0;
						return;
					}
					startBrowserTracingNavigationSpan(client, {
						name: hasSpanStreamingEnabled(client) ? NAVIGATION_SPAN_NAME_FALLBACK : pathname,
						attributes: {
							[BUGTRACK_SEGMENT_NAME_SOURCE]: "url",
							[BUGTRACK_OP]: NAVIGATION,
							[BUGTRACK_ORIGIN]: "auto.navigation.react_router.instrumentation_api",
							[NAVIGATION_TYPE]: "browser.popstate"
						}
					}, { url: getAbsoluteUrl(pathname) });
				});
				DEBUG_BUILD && debug.log("React Router popstate listener registered for browser back/forward navigation.");
			}
			router.instrument({
				async navigate(callNavigate, info) {
					if (info.to === 0) {
						const result = await callNavigate();
						if (result.status === "error" && result.error instanceof Error) captureInstrumentationError(result, captureErrors, "react_router.navigate", { [URL_FULL]: filterCollectedUrl(info.currentUrl) });
						return;
					}
					GLOBAL_WITH_FLAGS[BUGTRACK_NAVIGATE_HOOK_INVOKED_FLAG] = true;
					if (typeof info.to === "number") {
						const client = getClient();
						let navigationSpan;
						if (client) {
							const navigationType = info.to < 0 ? "router.back" : "router.forward";
							const currentPathname = WINDOW.location?.pathname || info.currentUrl;
							navigationSpan = startBrowserTracingNavigationSpan(client, {
								name: hasSpanStreamingEnabled(client) ? NAVIGATION_SPAN_NAME_FALLBACK : currentPathname,
								attributes: {
									[BUGTRACK_SEGMENT_NAME_SOURCE]: "url",
									[BUGTRACK_OP]: NAVIGATION,
									[BUGTRACK_ORIGIN]: "auto.navigation.react_router.instrumentation_api",
									[NAVIGATION_TYPE]: navigationType
								}
							}, { url: getAbsoluteUrl(currentPathname) });
							currentNumericNavigationSpan = navigationSpan;
						}
						try {
							const result = await callNavigate();
							if (navigationSpan && WINDOW.location) finalizeNavigationSpanFromHydratedRouter(navigationSpan);
							if (result.status === "error" && result.error instanceof Error) {
								if (navigationSpan) navigationSpan.setStatus({
									code: SPAN_STATUS_ERROR,
									message: "internal_error"
								});
								captureInstrumentationError(result, captureErrors, "react_router.navigate", { [URL_FULL]: WINDOW.location?.pathname || filterCollectedUrl(info.currentUrl) });
							}
						} finally {
							currentNumericNavigationSpan = void 0;
						}
						return;
					}
					const client = getClient();
					const toPath = resolveNavigateArg(info.to);
					let navigationSpan;
					if (client) navigationSpan = startBrowserTracingNavigationSpan(client, {
						name: hasSpanStreamingEnabled(client) ? NAVIGATION_SPAN_NAME_FALLBACK : toPath,
						attributes: {
							[BUGTRACK_SEGMENT_NAME_SOURCE]: "url",
							[BUGTRACK_OP]: NAVIGATION,
							[BUGTRACK_ORIGIN]: "auto.navigation.react_router.instrumentation_api",
							[NAVIGATION_TYPE]: "router.navigate"
						}
					}, { url: resolveNavigateAbsoluteUrl(info.to, info.currentUrl) });
					const result = await callNavigate();
					if (result.status === "error" && result.error instanceof Error) {
						if (navigationSpan) navigationSpan.setStatus({
							code: SPAN_STATUS_ERROR,
							message: "internal_error"
						});
						captureInstrumentationError(result, captureErrors, "react_router.navigate", { [URL_FULL]: filterCollectedUrl(toPath) });
					}
				},
				async fetch(callFetch, info) {
					const client = getClient();
					const hasSpanStreaming = !!client && hasSpanStreamingEnabled(client);
					const description = `Fetcher ${info.fetcherKey}`;
					await startSpan$1({
						name: hasSpanStreaming ? "fetcher" : description,
						attributes: {
							[BUGTRACK_OP]: FUNCTION,
							[CODE_FUNCTION_NAME]: "fetcher",
							[BUGTRACK_ORIGIN]: "auto.function.react_router.instrumentation_api",
							...hasSpanStreaming && { [BUGTRACK_DESCRIPTION]: description }
						}
					}, async (span) => {
						const result = await callFetch();
						if (result.status === "error" && result.error instanceof Error) {
							span.setStatus({
								code: SPAN_STATUS_ERROR,
								message: "internal_error"
							});
							captureInstrumentationError(result, captureErrors, "react_router.fetcher", { [URL_FULL]: filterCollectedUrl(info.href) });
						}
					});
				}
			});
		},
		route(route) {
			const routeId = route.id;
			route.instrument({
				async loader(callLoader, info) {
					const urlPath = getPathFromRequest(info.request);
					const pattern = normalizeRoutePath(getPattern(info));
					const routePattern = pattern || urlPath;
					updateRootSpanRoute(routePattern, !!pattern);
					const client = getClient();
					const hasSpanStreaming = !!client && hasSpanStreamingEnabled(client);
					await startSpan$1({
						name: hasSpanStreaming ? "clientLoader" : routePattern,
						attributes: {
							[BUGTRACK_OP]: FUNCTION,
							[CODE_FUNCTION_NAME]: "clientLoader",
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
							captureInstrumentationError(result, captureErrors, "react_router.client_loader", { [URL_FULL]: urlPath });
						}
					});
				},
				async action(callAction, info) {
					const urlPath = getPathFromRequest(info.request);
					const pattern = normalizeRoutePath(getPattern(info));
					const routePattern = pattern || urlPath;
					updateRootSpanRoute(routePattern, !!pattern);
					const client = getClient();
					const hasSpanStreaming = !!client && hasSpanStreamingEnabled(client);
					await startSpan$1({
						name: hasSpanStreaming ? "clientAction" : routePattern,
						attributes: {
							[BUGTRACK_OP]: FUNCTION,
							[CODE_FUNCTION_NAME]: "clientAction",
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
							captureInstrumentationError(result, captureErrors, "react_router.client_action", { [URL_FULL]: urlPath });
						}
					});
				},
				async middleware(callMiddleware, info) {
					const urlPath = getPathFromRequest(info.request);
					const routePattern = normalizeRoutePath(getPattern(info)) || urlPath;
					let counters = middlewareCountersMap.get(info.request);
					if (!counters) {
						counters = {};
						middlewareCountersMap.set(info.request, counters);
					}
					const middlewareIndex = counters[routeId] ?? 0;
					counters[routeId] = middlewareIndex + 1;
					await startSpan$1({
						name: `middleware ${routeId}`,
						attributes: {
							[BUGTRACK_OP]: MIDDLEWARE,
							[CODE_FUNCTION_NAME]: "clientMiddleware",
							[BUGTRACK_ORIGIN]: "auto.function.react_router.instrumentation_api",
							"react_router.route.id": routeId,
							[HTTP_ROUTE]: routePattern,
							"react_router.middleware.index": middlewareIndex
						}
					}, async (span) => {
						const result = await callMiddleware();
						if (result.status === "error" && result.error instanceof Error) {
							span.setStatus({
								code: SPAN_STATUS_ERROR,
								message: "internal_error"
							});
							captureInstrumentationError(result, captureErrors, "react_router.client_middleware", { [URL_FULL]: urlPath });
						}
					});
				},
				async lazy(callLazy) {
					await startSpan$1({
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
							captureInstrumentationError(result, captureErrors, "react_router.client_lazy", {});
						}
					});
				}
			});
		}
	};
}
/**
* Updates the active navigation/pageload root span name with the parameterized route, so the
* transaction reflects the parameterized route pattern (e.g. `/users/:id`).
*/
function updateRootSpanRoute(routeName, hasPattern) {
	if (!hasPattern) return;
	const activeSpan = getActiveSpan();
	const rootSpan = activeSpan && getRootSpan(activeSpan);
	if (!rootSpan) return;
	const { attributes } = spanToJSON(rootSpan);
	const op = attributes[BUGTRACK_OP];
	if (op !== "navigation" && op !== "pageload") return;
	updateSpanName(rootSpan, routeName);
	rootSpan.setAttributes({
		[BUGTRACK_SEGMENT_NAME_SOURCE]: "route",
		[URL_TEMPLATE]: routeName
	});
}
/**
* Check if React Router's instrumentation API is being used on the client.
*/
function isClientInstrumentationApiUsed() {
	return !!GLOBAL_WITH_FLAGS[BUGTRACK_CLIENT_INSTRUMENTATION_FLAG];
}
/**
* Check if React Router's instrumentation API's navigate hook was invoked.
*/
function isNavigateHookInvoked() {
	return !!GLOBAL_WITH_FLAGS[BUGTRACK_NAVIGATE_HOOK_INVOKED_FLAG];
}
export { createBugTrackClientInstrumentation, isClientInstrumentationApiUsed, isNavigateHookInvoked };

//# sourceMappingURL=createClientInstrumentation.js.map