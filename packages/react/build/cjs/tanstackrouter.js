let _bugtrack_browser = require("@bugtrack/browser");
let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_conventions_attributes = require("@bugtrack/conventions/attributes");
let _bugtrack_conventions_op = require("@bugtrack/conventions/op");
// src/tanstackrouter.ts
/**
* Traces pageloads and navigations with TanStack Router (`@tanstack/react-router` >=1.64.0).
*
* @param router A TanStack Router `Router` instance that should be used for routing instrumentation.
* @param options BugTrack browser tracing configuration.
*/
function tanstackRouterBrowserTracingIntegration(router, options = {}) {
	const castRouterInstance = router;
	const browserTracingIntegrationInstance = (0, _bugtrack_browser.browserTracingIntegration)({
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
				const matchedRoutes = castRouterInstance.matchRoutes(pathname, search, {
					preload: false,
					throwOnError: false
				});
				const lastMatch = matchedRoutes[matchedRoutes.length - 1];
				return lastMatch?.routeId !== "__root__" ? lastMatch : void 0;
			};
			const applyRouteMatch = (span, match, toLocation, fallbackName) => {
				span.updateName(match ? match.routeId : fallbackName);
				span.setAttribute(_bugtrack_conventions_attributes.BUGTRACK_SEGMENT_NAME_SOURCE, match ? "route" : "url");
				span.setAttributes({
					...match && { [_bugtrack_conventions_attributes.URL_TEMPLATE]: match.routeId },
					...locationToSpanUrlAttributes(castRouterInstance, toLocation),
					...routeMatchToParamSpanAttributes(match)
				});
			};
			const initialWindowLocation = _bugtrack_browser.WINDOW.location;
			if (instrumentPageLoad && initialWindowLocation) {
				const initialRouterLocation = castRouterInstance.state?.location;
				const routeMatch = initialRouterLocation ? resolveRouteMatch(initialRouterLocation.pathname, initialRouterLocation.search) : resolveRouteMatch(initialWindowLocation.pathname, castRouterInstance.options.parseSearch(initialWindowLocation.search));
				const pageloadSpan = (0, _bugtrack_browser.startBrowserTracingPageLoadSpan)(client, {
					name: routeMatch ? routeMatch.routeId : (0, _bugtrack_core.hasSpanStreamingEnabled)(client) ? _bugtrack_core.PAGELOAD_SPAN_NAME_FALLBACK : initialWindowLocation.pathname,
					attributes: {
						[_bugtrack_conventions_attributes.BUGTRACK_OP]: _bugtrack_conventions_op.PAGELOAD,
						[_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: "auto.pageload.react.tanstack_router",
						[_bugtrack_conventions_attributes.BUGTRACK_SEGMENT_NAME_SOURCE]: routeMatch ? "route" : "url",
						[_bugtrack_conventions_attributes.URL_TEMPLATE]: routeMatch?.routeId,
						...routeMatchToParamSpanAttributes(routeMatch)
					}
				});
				const unsubscribePageloadResolved = castRouterInstance.subscribe("onResolved", (onResolvedArgs) => {
					unsubscribePageloadResolved();
					if (!pageloadSpan) return;
					const { toLocation } = onResolvedArgs;
					const resolvedMatch = resolveRouteMatch(toLocation.pathname, toLocation.search);
					applyRouteMatch(pageloadSpan, resolvedMatch, toLocation, (0, _bugtrack_core.hasSpanStreamingEnabled)(client) ? _bugtrack_core.PAGELOAD_SPAN_NAME_FALLBACK : toLocation.pathname);
				});
			}
			if (instrumentNavigation) {
				let inFlightNavigationSpan;
				castRouterInstance.subscribe("onBeforeLoad", (onBeforeLoadArgs) => {
					const { toLocation, fromLocation } = onBeforeLoadArgs;
					if (!fromLocation || toLocation.state === fromLocation.state) return;
					const routeMatch = resolveRouteMatch(toLocation.pathname, toLocation.search);
					const fallbackName = (0, _bugtrack_core.hasSpanStreamingEnabled)(client) ? _bugtrack_core.NAVIGATION_SPAN_NAME_FALLBACK : _bugtrack_browser.WINDOW.location?.pathname || toLocation.pathname;
					if (inFlightNavigationSpan) {
						applyRouteMatch(inFlightNavigationSpan, routeMatch, toLocation, fallbackName);
						return;
					}
					inFlightNavigationSpan = (0, _bugtrack_browser.startBrowserTracingNavigationSpan)(client, {
						name: routeMatch ? routeMatch.routeId : fallbackName,
						attributes: {
							[_bugtrack_conventions_attributes.BUGTRACK_OP]: _bugtrack_conventions_op.NAVIGATION,
							[_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: "auto.navigation.react.tanstack_router",
							[_bugtrack_conventions_attributes.BUGTRACK_SEGMENT_NAME_SOURCE]: routeMatch ? "route" : "url",
							[_bugtrack_conventions_attributes.URL_TEMPLATE]: routeMatch?.routeId,
							...routeMatchToParamSpanAttributes(routeMatch)
						}
					}, { url: locationToAbsoluteUrl(castRouterInstance, toLocation) });
				});
				castRouterInstance.subscribe("onResolved", (onResolvedArgs) => {
					const span = inFlightNavigationSpan;
					inFlightNavigationSpan = void 0;
					if (!span) return;
					const { toLocation } = onResolvedArgs;
					const resolvedMatch = resolveRouteMatch(toLocation.pathname, toLocation.search);
					if (resolvedMatch) applyRouteMatch(span, resolvedMatch, toLocation, (0, _bugtrack_core.hasSpanStreamingEnabled)(client) ? _bugtrack_core.NAVIGATION_SPAN_NAME_FALLBACK : _bugtrack_browser.WINDOW.location?.pathname || toLocation.pathname);
				});
			}
		}
	};
}
function locationToAbsoluteUrl(router, location) {
	const search = router.options.stringifySearch?.(location.search) ?? "";
	const pathWithSearch = `${location.pathname}${search && search !== "?" ? search : ""}`;
	return (0, _bugtrack_browser.getAbsoluteUrl)(pathWithSearch);
}
function locationToSpanUrlAttributes(router, location) {
	const absoluteUrl = locationToAbsoluteUrl(router, location);
	return {
		[_bugtrack_conventions_attributes.URL_PATH]: location.pathname,
		[_bugtrack_conventions_attributes.URL_FULL]: (0, _bugtrack_core.filterCollectedUrl)(absoluteUrl)
	};
}
function routeMatchToParamSpanAttributes(match) {
	if (!match) return {};
	const paramAttributes = {};
	Object.entries(match.params).forEach(([key, value]) => {
		paramAttributes[`${_bugtrack_conventions_attributes.URL_PATH_PARAMETER_KEY_BASE}.${key}`] = value;
		paramAttributes[`${_bugtrack_conventions_attributes.PARAMS_KEY_BASE}.${key}`] = value;
	});
	return paramAttributes;
}
exports.tanstackRouterBrowserTracingIntegration = tanstackRouterBrowserTracingIntegration;

//# sourceMappingURL=tanstackrouter.js.map