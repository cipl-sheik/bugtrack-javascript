import { WINDOW, browserTracingIntegration, getAbsoluteUrl, startBrowserTracingNavigationSpan, startBrowserTracingPageLoadSpan } from "@bugtrack/browser";
import { BUGTRACK_OP, BUGTRACK_ORIGIN, BUGTRACK_SEGMENT_NAME_SOURCE, PARAMS_KEY_BASE, URL_FULL, URL_PATH, URL_PATH_PARAMETER_KEY_BASE, URL_TEMPLATE } from "@bugtrack/conventions/attributes";
import { NAVIGATION, PAGELOAD } from "@bugtrack/conventions/op";
import { NAVIGATION_SPAN_NAME_FALLBACK, PAGELOAD_SPAN_NAME_FALLBACK, filterCollectedUrl, hasSpanStreamingEnabled } from "@bugtrack/core";
// src/tanstackrouter.ts
/**
* Traces pageloads and navigations with TanStack Router (`@tanstack/solid-router` >=1.64.0).
*
* @param router A TanStack Router `Router` instance that should be used for routing instrumentation.
* @param options BugTrack browser tracing configuration.
*/
function tanstackRouterBrowserTracingIntegration(router, options = {}) {
	const browserTracingIntegrationInstance = browserTracingIntegration({
		...options,
		instrumentNavigation: false,
		instrumentPageLoad: false
	});
	const { instrumentPageLoad = true, instrumentNavigation = true } = options;
	return {
		...browserTracingIntegrationInstance,
		_options: options,
		afterAllSetup(client) {
			browserTracingIntegrationInstance.afterAllSetup(client);
			const resolveRouteMatch = (pathname, search) => {
				const matchedRoutes = router.matchRoutes(pathname, search, {
					preload: false,
					throwOnError: false
				});
				const lastMatch = matchedRoutes[matchedRoutes.length - 1];
				return lastMatch?.routeId !== "__root__" ? lastMatch : void 0;
			};
			const applyRouteMatch = (span, match, toLocation, fallbackName) => {
				span.updateName(match ? match.routeId : fallbackName);
				span.setAttribute(BUGTRACK_SEGMENT_NAME_SOURCE, match ? "route" : "url");
				span.setAttributes({
					[URL_TEMPLATE]: match?.routeId,
					...locationToSpanUrlAttributes(router, toLocation),
					...routeMatchToParamSpanAttributes(match)
				});
			};
			const initialWindowLocation = WINDOW.location;
			if (instrumentPageLoad && initialWindowLocation) {
				const routeMatch = resolveRouteMatch(initialWindowLocation.pathname, router.options.parseSearch(initialWindowLocation.search));
				const pageloadSpan = startBrowserTracingPageLoadSpan(client, {
					name: routeMatch ? routeMatch.routeId : hasSpanStreamingEnabled(client) ? PAGELOAD_SPAN_NAME_FALLBACK : initialWindowLocation.pathname,
					attributes: {
						[BUGTRACK_OP]: PAGELOAD,
						[BUGTRACK_ORIGIN]: "auto.pageload.solid.tanstack_router",
						[BUGTRACK_SEGMENT_NAME_SOURCE]: routeMatch ? "route" : "url",
						[URL_TEMPLATE]: routeMatch?.routeId,
						...routeMatchToParamSpanAttributes(routeMatch)
					}
				});
				const unsubscribePageloadResolved = router.subscribe("onResolved", (onResolvedArgs) => {
					unsubscribePageloadResolved();
					if (!pageloadSpan) return;
					const { toLocation } = onResolvedArgs;
					const resolvedMatch = resolveRouteMatch(toLocation.pathname, toLocation.search);
					if (resolvedMatch) applyRouteMatch(pageloadSpan, resolvedMatch, toLocation, hasSpanStreamingEnabled(client) ? PAGELOAD_SPAN_NAME_FALLBACK : toLocation.pathname);
				});
			}
			if (instrumentNavigation) {
				let inFlightNavigationSpan;
				router.subscribe("onBeforeLoad", (onBeforeLoadArgs) => {
					const { toLocation, fromLocation } = onBeforeLoadArgs;
					if (!fromLocation || toLocation.state === fromLocation.state) return;
					const routeMatch = resolveRouteMatch(toLocation.pathname, toLocation.search);
					const fallbackName = hasSpanStreamingEnabled(client) ? NAVIGATION_SPAN_NAME_FALLBACK : WINDOW.location?.pathname || toLocation.pathname;
					if (inFlightNavigationSpan) {
						applyRouteMatch(inFlightNavigationSpan, routeMatch, toLocation, fallbackName);
						return;
					}
					inFlightNavigationSpan = startBrowserTracingNavigationSpan(client, {
						name: routeMatch ? routeMatch.routeId : fallbackName,
						attributes: {
							[BUGTRACK_OP]: NAVIGATION,
							[BUGTRACK_ORIGIN]: "auto.navigation.solid.tanstack_router",
							[BUGTRACK_SEGMENT_NAME_SOURCE]: routeMatch ? "route" : "url",
							[URL_TEMPLATE]: routeMatch?.routeId,
							...routeMatchToParamSpanAttributes(routeMatch)
						}
					}, { url: locationToAbsoluteUrl(router, toLocation) });
				});
				router.subscribe("onResolved", (onResolvedArgs) => {
					const span = inFlightNavigationSpan;
					inFlightNavigationSpan = void 0;
					if (!span) return;
					const { toLocation } = onResolvedArgs;
					const resolvedMatch = resolveRouteMatch(toLocation.pathname, toLocation.search);
					if (resolvedMatch) applyRouteMatch(span, resolvedMatch, toLocation, hasSpanStreamingEnabled(client) ? NAVIGATION_SPAN_NAME_FALLBACK : WINDOW.location?.pathname || toLocation.pathname);
				});
			}
		}
	};
}
function locationToAbsoluteUrl(router, location) {
	const search = router.options.stringifySearch?.(location.search) ?? "";
	const pathWithSearch = `${location.pathname}${search && search !== "?" ? search : ""}`;
	return getAbsoluteUrl(pathWithSearch);
}
function locationToSpanUrlAttributes(router, location) {
	const absoluteUrl = locationToAbsoluteUrl(router, location);
	return {
		[URL_PATH]: location.pathname,
		[URL_FULL]: filterCollectedUrl(absoluteUrl)
	};
}
function routeMatchToParamSpanAttributes(match) {
	if (!match) return {};
	const paramAttributes = {};
	Object.entries(match.params).forEach(([key, value]) => {
		paramAttributes[`${URL_PATH_PARAMETER_KEY_BASE}.${key}`] = value;
		paramAttributes[`${PARAMS_KEY_BASE}.${key}`] = value;
	});
	return paramAttributes;
}
export { tanstackRouterBrowserTracingIntegration };

//# sourceMappingURL=tanstackrouter.js.map