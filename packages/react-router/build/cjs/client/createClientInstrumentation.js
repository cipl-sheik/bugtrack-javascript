let _bugtrack_browser = require("@bugtrack/browser");
let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_core_browser = require("@bugtrack/core/browser");
const require_debug_build = require("../common/debug-build.js");
const require_utils = require("../common/utils.js");
const require_utils$1 = require("./utils.js");
let _bugtrack_conventions_attributes = require("@bugtrack/conventions/attributes");
let _bugtrack_conventions_op = require("@bugtrack/conventions/op");
// src/client/createClientInstrumentation.ts
const WINDOW = _bugtrack_core.GLOBAL_OBJ;
let currentNumericNavigationSpan;
const middlewareCountersMap = /* @__PURE__ */ new WeakMap();
const BUGTRACK_CLIENT_INSTRUMENTATION_FLAG = "__bugtrackReactRouterClientInstrumentationUsed";
const BUGTRACK_NAVIGATE_HOOK_INVOKED_FLAG = "__bugtrackReactRouterNavigateHookInvoked";
const BUGTRACK_POPSTATE_LISTENER_ADDED_FLAG = "__bugtrackReactRouterPopstateListenerAdded";
const GLOBAL_WITH_FLAGS = _bugtrack_core.GLOBAL_OBJ;
/**
* Creates a BugTrack client instrumentation for React Router's instrumentation API.
*/
function createBugTrackClientInstrumentation(options = {}) {
	const { captureErrors = true } = options;
	require_debug_build.DEBUG_BUILD && _bugtrack_core.debug.log("React Router client instrumentation API created.");
	return {
		router(router) {
			GLOBAL_WITH_FLAGS[BUGTRACK_CLIENT_INSTRUMENTATION_FLAG] = true;
			require_debug_build.DEBUG_BUILD && _bugtrack_core.debug.log("React Router client instrumentation API router hook registered.");
			if (!GLOBAL_WITH_FLAGS[BUGTRACK_POPSTATE_LISTENER_ADDED_FLAG] && WINDOW.addEventListener) {
				GLOBAL_WITH_FLAGS[BUGTRACK_POPSTATE_LISTENER_ADDED_FLAG] = true;
				WINDOW.addEventListener("popstate", () => {
					const client = (0, _bugtrack_core.getClient)();
					if (!client) {
						currentNumericNavigationSpan = void 0;
						return;
					}
					const pathname = WINDOW.location?.pathname || "/";
					if (currentNumericNavigationSpan) {
						if (currentNumericNavigationSpan.isRecording()) require_utils$1.updateNavigationSpanUrlFromLocation(currentNumericNavigationSpan);
						currentNumericNavigationSpan = void 0;
						return;
					}
					(0, _bugtrack_browser.startBrowserTracingNavigationSpan)(client, {
						name: (0, _bugtrack_core.hasSpanStreamingEnabled)(client) ? _bugtrack_core.NAVIGATION_SPAN_NAME_FALLBACK : pathname,
						attributes: {
							[_bugtrack_conventions_attributes.BUGTRACK_SEGMENT_NAME_SOURCE]: "url",
							[_bugtrack_conventions_attributes.BUGTRACK_OP]: _bugtrack_conventions_op.NAVIGATION,
							[_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: "auto.navigation.react_router.instrumentation_api",
							[_bugtrack_conventions_attributes.NAVIGATION_TYPE]: "browser.popstate"
						}
					}, { url: (0, _bugtrack_browser.getAbsoluteUrl)(pathname) });
				});
				require_debug_build.DEBUG_BUILD && _bugtrack_core.debug.log("React Router popstate listener registered for browser back/forward navigation.");
			}
			router.instrument({
				async navigate(callNavigate, info) {
					if (info.to === 0) {
						const result = await callNavigate();
						if (result.status === "error" && result.error instanceof Error) require_utils.captureInstrumentationError(result, captureErrors, "react_router.navigate", { [_bugtrack_conventions_attributes.URL_FULL]: (0, _bugtrack_core.filterCollectedUrl)(info.currentUrl) });
						return;
					}
					GLOBAL_WITH_FLAGS[BUGTRACK_NAVIGATE_HOOK_INVOKED_FLAG] = true;
					if (typeof info.to === "number") {
						const client = (0, _bugtrack_core.getClient)();
						let navigationSpan;
						if (client) {
							const navigationType = info.to < 0 ? "router.back" : "router.forward";
							const currentPathname = WINDOW.location?.pathname || info.currentUrl;
							navigationSpan = (0, _bugtrack_browser.startBrowserTracingNavigationSpan)(client, {
								name: (0, _bugtrack_core.hasSpanStreamingEnabled)(client) ? _bugtrack_core.NAVIGATION_SPAN_NAME_FALLBACK : currentPathname,
								attributes: {
									[_bugtrack_conventions_attributes.BUGTRACK_SEGMENT_NAME_SOURCE]: "url",
									[_bugtrack_conventions_attributes.BUGTRACK_OP]: _bugtrack_conventions_op.NAVIGATION,
									[_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: "auto.navigation.react_router.instrumentation_api",
									[_bugtrack_conventions_attributes.NAVIGATION_TYPE]: navigationType
								}
							}, { url: (0, _bugtrack_browser.getAbsoluteUrl)(currentPathname) });
							currentNumericNavigationSpan = navigationSpan;
						}
						try {
							const result = await callNavigate();
							if (navigationSpan && WINDOW.location) require_utils$1.finalizeNavigationSpanFromHydratedRouter(navigationSpan);
							if (result.status === "error" && result.error instanceof Error) {
								if (navigationSpan) navigationSpan.setStatus({
									code: _bugtrack_core.SPAN_STATUS_ERROR,
									message: "internal_error"
								});
								require_utils.captureInstrumentationError(result, captureErrors, "react_router.navigate", { [_bugtrack_conventions_attributes.URL_FULL]: WINDOW.location?.pathname || (0, _bugtrack_core.filterCollectedUrl)(info.currentUrl) });
							}
						} finally {
							currentNumericNavigationSpan = void 0;
						}
						return;
					}
					const client = (0, _bugtrack_core.getClient)();
					const toPath = require_utils$1.resolveNavigateArg(info.to);
					let navigationSpan;
					if (client) navigationSpan = (0, _bugtrack_browser.startBrowserTracingNavigationSpan)(client, {
						name: (0, _bugtrack_core.hasSpanStreamingEnabled)(client) ? _bugtrack_core.NAVIGATION_SPAN_NAME_FALLBACK : toPath,
						attributes: {
							[_bugtrack_conventions_attributes.BUGTRACK_SEGMENT_NAME_SOURCE]: "url",
							[_bugtrack_conventions_attributes.BUGTRACK_OP]: _bugtrack_conventions_op.NAVIGATION,
							[_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: "auto.navigation.react_router.instrumentation_api",
							[_bugtrack_conventions_attributes.NAVIGATION_TYPE]: "router.navigate"
						}
					}, { url: require_utils$1.resolveNavigateAbsoluteUrl(info.to, info.currentUrl) });
					const result = await callNavigate();
					if (result.status === "error" && result.error instanceof Error) {
						if (navigationSpan) navigationSpan.setStatus({
							code: _bugtrack_core.SPAN_STATUS_ERROR,
							message: "internal_error"
						});
						require_utils.captureInstrumentationError(result, captureErrors, "react_router.navigate", { [_bugtrack_conventions_attributes.URL_FULL]: (0, _bugtrack_core.filterCollectedUrl)(toPath) });
					}
				},
				async fetch(callFetch, info) {
					const client = (0, _bugtrack_core.getClient)();
					const hasSpanStreaming = !!client && (0, _bugtrack_core.hasSpanStreamingEnabled)(client);
					const description = `Fetcher ${info.fetcherKey}`;
					await (0, _bugtrack_core_browser.startSpan)({
						name: hasSpanStreaming ? "fetcher" : description,
						attributes: {
							[_bugtrack_conventions_attributes.BUGTRACK_OP]: _bugtrack_conventions_op.FUNCTION,
							[_bugtrack_conventions_attributes.CODE_FUNCTION_NAME]: "fetcher",
							[_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: "auto.function.react_router.instrumentation_api",
							...hasSpanStreaming && { [_bugtrack_conventions_attributes.BUGTRACK_DESCRIPTION]: description }
						}
					}, async (span) => {
						const result = await callFetch();
						if (result.status === "error" && result.error instanceof Error) {
							span.setStatus({
								code: _bugtrack_core.SPAN_STATUS_ERROR,
								message: "internal_error"
							});
							require_utils.captureInstrumentationError(result, captureErrors, "react_router.fetcher", { [_bugtrack_conventions_attributes.URL_FULL]: (0, _bugtrack_core.filterCollectedUrl)(info.href) });
						}
					});
				}
			});
		},
		route(route) {
			const routeId = route.id;
			route.instrument({
				async loader(callLoader, info) {
					const urlPath = require_utils.getPathFromRequest(info.request);
					const pattern = require_utils.normalizeRoutePath(require_utils.getPattern(info));
					const routePattern = pattern || urlPath;
					updateRootSpanRoute(routePattern, !!pattern);
					const client = (0, _bugtrack_core.getClient)();
					const hasSpanStreaming = !!client && (0, _bugtrack_core.hasSpanStreamingEnabled)(client);
					await (0, _bugtrack_core_browser.startSpan)({
						name: hasSpanStreaming ? "clientLoader" : routePattern,
						attributes: {
							[_bugtrack_conventions_attributes.BUGTRACK_OP]: _bugtrack_conventions_op.FUNCTION,
							[_bugtrack_conventions_attributes.CODE_FUNCTION_NAME]: "clientLoader",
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
							require_utils.captureInstrumentationError(result, captureErrors, "react_router.client_loader", { [_bugtrack_conventions_attributes.URL_FULL]: urlPath });
						}
					});
				},
				async action(callAction, info) {
					const urlPath = require_utils.getPathFromRequest(info.request);
					const pattern = require_utils.normalizeRoutePath(require_utils.getPattern(info));
					const routePattern = pattern || urlPath;
					updateRootSpanRoute(routePattern, !!pattern);
					const client = (0, _bugtrack_core.getClient)();
					const hasSpanStreaming = !!client && (0, _bugtrack_core.hasSpanStreamingEnabled)(client);
					await (0, _bugtrack_core_browser.startSpan)({
						name: hasSpanStreaming ? "clientAction" : routePattern,
						attributes: {
							[_bugtrack_conventions_attributes.BUGTRACK_OP]: _bugtrack_conventions_op.FUNCTION,
							[_bugtrack_conventions_attributes.CODE_FUNCTION_NAME]: "clientAction",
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
							require_utils.captureInstrumentationError(result, captureErrors, "react_router.client_action", { [_bugtrack_conventions_attributes.URL_FULL]: urlPath });
						}
					});
				},
				async middleware(callMiddleware, info) {
					const urlPath = require_utils.getPathFromRequest(info.request);
					const routePattern = require_utils.normalizeRoutePath(require_utils.getPattern(info)) || urlPath;
					let counters = middlewareCountersMap.get(info.request);
					if (!counters) {
						counters = {};
						middlewareCountersMap.set(info.request, counters);
					}
					const middlewareIndex = counters[routeId] ?? 0;
					counters[routeId] = middlewareIndex + 1;
					await (0, _bugtrack_core_browser.startSpan)({
						name: `middleware ${routeId}`,
						attributes: {
							[_bugtrack_conventions_attributes.BUGTRACK_OP]: _bugtrack_conventions_op.MIDDLEWARE,
							[_bugtrack_conventions_attributes.CODE_FUNCTION_NAME]: "clientMiddleware",
							[_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: "auto.function.react_router.instrumentation_api",
							"react_router.route.id": routeId,
							[_bugtrack_conventions_attributes.HTTP_ROUTE]: routePattern,
							"react_router.middleware.index": middlewareIndex
						}
					}, async (span) => {
						const result = await callMiddleware();
						if (result.status === "error" && result.error instanceof Error) {
							span.setStatus({
								code: _bugtrack_core.SPAN_STATUS_ERROR,
								message: "internal_error"
							});
							require_utils.captureInstrumentationError(result, captureErrors, "react_router.client_middleware", { [_bugtrack_conventions_attributes.URL_FULL]: urlPath });
						}
					});
				},
				async lazy(callLazy) {
					await (0, _bugtrack_core_browser.startSpan)({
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
							require_utils.captureInstrumentationError(result, captureErrors, "react_router.client_lazy", {});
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
	const activeSpan = (0, _bugtrack_core.getActiveSpan)();
	const rootSpan = activeSpan && (0, _bugtrack_core.getRootSpan)(activeSpan);
	if (!rootSpan) return;
	const { attributes } = (0, _bugtrack_core.spanToJSON)(rootSpan);
	const op = attributes[_bugtrack_conventions_attributes.BUGTRACK_OP];
	if (op !== "navigation" && op !== "pageload") return;
	(0, _bugtrack_core.updateSpanName)(rootSpan, routeName);
	rootSpan.setAttributes({
		[_bugtrack_conventions_attributes.BUGTRACK_SEGMENT_NAME_SOURCE]: "route",
		[_bugtrack_conventions_attributes.URL_TEMPLATE]: routeName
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
exports.createBugTrackClientInstrumentation = createBugTrackClientInstrumentation;
exports.isClientInstrumentationApiUsed = isClientInstrumentationApiUsed;
exports.isNavigateHookInvoked = isNavigateHookInvoked;

//# sourceMappingURL=createClientInstrumentation.js.map