let _bugtrack_browser = require("@bugtrack/browser");
let _bugtrack_core = require("@bugtrack/core");
const require_debug_build = require("../common/debug-build.js");
const require_createClientInstrumentation = require("./createClientInstrumentation.js");
const require_utils = require("./utils.js");
let _bugtrack_conventions_attributes = require("@bugtrack/conventions/attributes");
let _bugtrack_conventions_op = require("@bugtrack/conventions/op");
// src/client/hydratedRouter.ts
const GLOBAL_OBJ_WITH_DATA_ROUTER = _bugtrack_core.GLOBAL_OBJ;
const WINDOW = _bugtrack_core.GLOBAL_OBJ;
const MAX_RETRIES = 40;
/**
* Instruments the React Router Data Router for pageloads and navigation.
*
* This function waits for the router to be available after hydration, then:
* 1. Updates the pageload transaction with parameterized route info
* 2. Patches router.navigate() to create navigation transactions
* 3. Subscribes to router state changes to update navigation transactions with parameterized routes
*/
function instrumentHydratedRouter() {
	function trySubscribe() {
		const router = GLOBAL_OBJ_WITH_DATA_ROUTER.__reactRouterDataRouter;
		if (router) {
			const pageloadSpan = getActiveRootSpan();
			if (pageloadSpan) {
				const pageloadPath = (0, _bugtrack_core.spanToJSON)(pageloadSpan).attributes[_bugtrack_conventions_attributes.URL_PATH];
				if (typeof pageloadPath === "string" && require_utils.normalizePathname(router.state.location.pathname) === require_utils.normalizePathname(pageloadPath)) {
					pageloadSpan.setAttribute(_bugtrack_conventions_attributes.BUGTRACK_ORIGIN, "auto.pageload.react_router");
					require_utils.updateSpanWithParameterizedRoute(pageloadSpan, router.state);
				}
			}
			if (typeof router.navigate === "function") {
				const originalNav = router.navigate.bind(router);
				router.navigate = function bugtrackPatchedNavigate(...args) {
					if (!require_createClientInstrumentation.isClientInstrumentationApiUsed()) {
						const target = args[0];
						if (typeof target === "number") {
							if (target !== 0) {
								const currentPathname = WINDOW.location?.pathname || "/";
								const navigationSpan = maybeCreateNavigationTransaction(currentPathname, (0, _bugtrack_browser.getAbsoluteUrl)(currentPathname), "url");
								const result = originalNav(...args);
								if (navigationSpan) {
									if ((0, _bugtrack_core.isThenable)(result)) result.then(() => require_utils.finalizeNavigationSpanFromRouterState(navigationSpan, router.state), () => require_utils.finalizeNavigationSpanFromRouterState(navigationSpan, router.state));
									else require_utils.finalizeNavigationSpanFromRouterState(navigationSpan, router.state);
								}
								return result;
							}
						} else maybeCreateNavigationTransaction(require_utils.resolveNavigateArg(target) || "<unknown route>", require_utils.resolveNavigateAbsoluteUrl(target), "url");
					}
					return originalNav(...args);
				};
			}
			router.subscribe((newState) => {
				const rootSpan = getActiveRootSpan();
				if (!rootSpan) return;
				const rootSpanJson = (0, _bugtrack_core.spanToJSON)(rootSpan);
				const rootSpanAttributes = rootSpanJson.attributes;
				if (rootSpanAttributes[_bugtrack_conventions_attributes.BUGTRACK_OP] === "navigation" && require_createClientInstrumentation.isClientInstrumentationApiUsed() && rootSpanAttributes[_bugtrack_conventions_attributes.BUGTRACK_SEGMENT_NAME_SOURCE] === "route") return;
				const rootSpanName = rootSpanJson.name;
				const spanPathname = rootSpanAttributes[_bugtrack_conventions_attributes.URL_PATH];
				const destinationPathname = require_utils.normalizePathname(newState.location.pathname);
				if (rootSpanName && newState.navigation.state === "idle" && (destinationPathname === require_utils.normalizePathname(rootSpanName) || spanPathname && destinationPathname === require_utils.normalizePathname(spanPathname))) require_utils.updateSpanWithParameterizedRoute(rootSpan, newState);
			});
			return true;
		}
		return false;
	}
	if (!trySubscribe()) {
		let retryCount = 0;
		const interval = setInterval(() => {
			if (trySubscribe() || retryCount >= MAX_RETRIES) {
				if (retryCount >= MAX_RETRIES) require_debug_build.DEBUG_BUILD && _bugtrack_core.debug.warn("Unable to instrument React Router: router not found after hydration.");
				clearInterval(interval);
			}
			retryCount++;
		}, 50);
	}
}
function maybeCreateNavigationTransaction(name, url, source) {
	const client = (0, _bugtrack_core.getClient)();
	if (!client) return;
	return (0, _bugtrack_browser.startBrowserTracingNavigationSpan)(client, {
		name: source === "route" || !(0, _bugtrack_core.hasSpanStreamingEnabled)(client) ? name : _bugtrack_core.NAVIGATION_SPAN_NAME_FALLBACK,
		attributes: {
			[_bugtrack_conventions_attributes.BUGTRACK_SEGMENT_NAME_SOURCE]: source,
			[_bugtrack_conventions_attributes.BUGTRACK_OP]: _bugtrack_conventions_op.NAVIGATION,
			[_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: "auto.navigation.react_router",
			...source === "route" ? { [_bugtrack_conventions_attributes.URL_TEMPLATE]: name } : {}
		}
	}, { url });
}
function getActiveRootSpan() {
	const activeSpan = (0, _bugtrack_core.getActiveSpan)();
	if (!activeSpan) return;
	const rootSpan = (0, _bugtrack_core.getRootSpan)(activeSpan);
	const op = (0, _bugtrack_core.spanToJSON)(rootSpan).attributes[_bugtrack_conventions_attributes.BUGTRACK_OP];
	return op === "navigation" || op === "pageload" ? rootSpan : void 0;
}
exports.instrumentHydratedRouter = instrumentHydratedRouter;

//# sourceMappingURL=hydratedRouter.js.map