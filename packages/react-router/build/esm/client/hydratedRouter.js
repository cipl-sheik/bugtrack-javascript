import { getAbsoluteUrl, startBrowserTracingNavigationSpan } from "@bugtrack/browser";
import { GLOBAL_OBJ, NAVIGATION_SPAN_NAME_FALLBACK, debug, getActiveSpan, getClient, getRootSpan, hasSpanStreamingEnabled, isThenable, spanToJSON } from "@bugtrack/core";
import { DEBUG_BUILD } from "../common/debug-build.js";
import { isClientInstrumentationApiUsed } from "./createClientInstrumentation.js";
import { finalizeNavigationSpanFromRouterState, normalizePathname, resolveNavigateAbsoluteUrl, resolveNavigateArg, updateSpanWithParameterizedRoute } from "./utils.js";
import { BUGTRACK_OP, BUGTRACK_ORIGIN, BUGTRACK_SEGMENT_NAME_SOURCE, URL_PATH, URL_TEMPLATE } from "@bugtrack/conventions/attributes";
import { NAVIGATION } from "@bugtrack/conventions/op";
// src/client/hydratedRouter.ts
const GLOBAL_OBJ_WITH_DATA_ROUTER = GLOBAL_OBJ;
const WINDOW = GLOBAL_OBJ;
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
				const pageloadPath = spanToJSON(pageloadSpan).attributes[URL_PATH];
				if (typeof pageloadPath === "string" && normalizePathname(router.state.location.pathname) === normalizePathname(pageloadPath)) {
					pageloadSpan.setAttribute(BUGTRACK_ORIGIN, "auto.pageload.react_router");
					updateSpanWithParameterizedRoute(pageloadSpan, router.state);
				}
			}
			if (typeof router.navigate === "function") {
				const originalNav = router.navigate.bind(router);
				router.navigate = function bugtrackPatchedNavigate(...args) {
					if (!isClientInstrumentationApiUsed()) {
						const target = args[0];
						if (typeof target === "number") {
							if (target !== 0) {
								const currentPathname = WINDOW.location?.pathname || "/";
								const navigationSpan = maybeCreateNavigationTransaction(currentPathname, getAbsoluteUrl(currentPathname), "url");
								const result = originalNav(...args);
								if (navigationSpan) {
									if (isThenable(result)) result.then(() => finalizeNavigationSpanFromRouterState(navigationSpan, router.state), () => finalizeNavigationSpanFromRouterState(navigationSpan, router.state));
									else finalizeNavigationSpanFromRouterState(navigationSpan, router.state);
								}
								return result;
							}
						} else maybeCreateNavigationTransaction(resolveNavigateArg(target) || "<unknown route>", resolveNavigateAbsoluteUrl(target), "url");
					}
					return originalNav(...args);
				};
			}
			router.subscribe((newState) => {
				const rootSpan = getActiveRootSpan();
				if (!rootSpan) return;
				const rootSpanJson = spanToJSON(rootSpan);
				const rootSpanAttributes = rootSpanJson.attributes;
				if (rootSpanAttributes[BUGTRACK_OP] === "navigation" && isClientInstrumentationApiUsed() && rootSpanAttributes[BUGTRACK_SEGMENT_NAME_SOURCE] === "route") return;
				const rootSpanName = rootSpanJson.name;
				const spanPathname = rootSpanAttributes[URL_PATH];
				const destinationPathname = normalizePathname(newState.location.pathname);
				if (rootSpanName && newState.navigation.state === "idle" && (destinationPathname === normalizePathname(rootSpanName) || spanPathname && destinationPathname === normalizePathname(spanPathname))) updateSpanWithParameterizedRoute(rootSpan, newState);
			});
			return true;
		}
		return false;
	}
	if (!trySubscribe()) {
		let retryCount = 0;
		const interval = setInterval(() => {
			if (trySubscribe() || retryCount >= MAX_RETRIES) {
				if (retryCount >= MAX_RETRIES) DEBUG_BUILD && debug.warn("Unable to instrument React Router: router not found after hydration.");
				clearInterval(interval);
			}
			retryCount++;
		}, 50);
	}
}
function maybeCreateNavigationTransaction(name, url, source) {
	const client = getClient();
	if (!client) return;
	return startBrowserTracingNavigationSpan(client, {
		name: source === "route" || !hasSpanStreamingEnabled(client) ? name : NAVIGATION_SPAN_NAME_FALLBACK,
		attributes: {
			[BUGTRACK_SEGMENT_NAME_SOURCE]: source,
			[BUGTRACK_OP]: NAVIGATION,
			[BUGTRACK_ORIGIN]: "auto.navigation.react_router",
			...source === "route" ? { [URL_TEMPLATE]: name } : {}
		}
	}, { url });
}
function getActiveRootSpan() {
	const activeSpan = getActiveSpan();
	if (!activeSpan) return;
	const rootSpan = getRootSpan(activeSpan);
	const op = spanToJSON(rootSpan).attributes[BUGTRACK_OP];
	return op === "navigation" || op === "pageload" ? rootSpan : void 0;
}
export { instrumentHydratedRouter };

//# sourceMappingURL=hydratedRouter.js.map