import { NAVIGATION_SPAN_NAME_FALLBACK, PAGELOAD_SPAN_NAME_FALLBACK, ROUTER_SPAN_NAME_FALLBACK, hasSpanStreamingEnabled } from "@bugtrack/core";
import { _INTERNAL_withCacheOrigin } from "@bugtrack/core/browser";
import { WINDOW, getCurrentScope as getCurrentScope$1, startBrowserTracingNavigationSpan, startBrowserTracingPageLoadSpan, startInactiveSpan } from "@bugtrack/svelte";
import { BUGTRACK_OP, BUGTRACK_ORIGIN, BUGTRACK_SEGMENT_NAME_SOURCE, BUGTRACK_SVELTEKIT_NAVIGATION_FROM, BUGTRACK_SVELTEKIT_NAVIGATION_TO, BUGTRACK_SVELTEKIT_NAVIGATION_TYPE, URL_TEMPLATE } from "@bugtrack/conventions/attributes";
import { NAVIGATION, PAGELOAD, ROUTER } from "@bugtrack/conventions/op";
import { getCurrentNavigation, onNavigationChange, onPageRouteChange } from "./navigationState.svelte.js";
// src/client/svelte5BrowserTracing.ts
/**
* SvelteKit 3 / Svelte 5 browser tracing (`$app/state` runes). Selected at build time, so it's only
* bundled on Kit 3.
* @internal
*/
function instrumentSvelteKitTracing(client, options) {
	if (options.instrumentPageLoad !== false) _instrumentPageLoad(client);
	if (options.instrumentNavigation !== false) _instrumentNavigations(client);
}
function _instrumentPageLoad(client) {
	const initialPath = WINDOW.location?.pathname;
	const pageLoadSpan = startBrowserTracingPageLoadSpan(client, _INTERNAL_withCacheOrigin({
		name: hasSpanStreamingEnabled(client) ? PAGELOAD_SPAN_NAME_FALLBACK : initialPath,
		attributes: {
			[BUGTRACK_OP]: PAGELOAD,
			[BUGTRACK_ORIGIN]: "auto.pageload.sveltekit",
			[BUGTRACK_SEGMENT_NAME_SOURCE]: "url"
		}
	}, "static"));
	if (!pageLoadSpan) return;
	onPageRouteChange((routeId) => {
		if (routeId) {
			pageLoadSpan.updateName(routeId);
			pageLoadSpan.setAttributes({
				[BUGTRACK_SEGMENT_NAME_SOURCE]: "route",
				[URL_TEMPLATE]: routeId
			});
			getCurrentScope$1().setTransactionName(routeId);
		}
	});
}
function _instrumentNavigations(client) {
	let routingSpan;
	let activeNavigationId;
	function _startNavigation(navigation) {
		const from = navigation.from;
		const to = navigation.to;
		const rawRouteOrigin = from?.url.pathname || WINDOW.location?.pathname;
		const rawRouteDestination = to?.url.pathname;
		if (rawRouteOrigin === rawRouteDestination) return;
		const navigationId = to?.url.href;
		if (navigationId && navigationId === activeNavigationId) return;
		activeNavigationId = navigationId;
		const parameterizedRouteOrigin = from?.route.id;
		const parameterizedRouteDestination = to?.route.id;
		routingSpan?.end();
		const navigationInfo = {
			[BUGTRACK_SVELTEKIT_NAVIGATION_TYPE]: navigation.type,
			[BUGTRACK_SVELTEKIT_NAVIGATION_FROM]: parameterizedRouteOrigin || void 0,
			[BUGTRACK_SVELTEKIT_NAVIGATION_TO]: parameterizedRouteDestination || void 0
		};
		startBrowserTracingNavigationSpan(client, {
			name: parameterizedRouteDestination || (hasSpanStreamingEnabled(client) ? NAVIGATION_SPAN_NAME_FALLBACK : rawRouteDestination || "unknown"),
			attributes: {
				[BUGTRACK_OP]: NAVIGATION,
				[BUGTRACK_ORIGIN]: "auto.navigation.sveltekit",
				[BUGTRACK_SEGMENT_NAME_SOURCE]: parameterizedRouteDestination ? "route" : "url",
				...parameterizedRouteDestination && { [URL_TEMPLATE]: parameterizedRouteDestination },
				...navigationInfo
			}
		}, { url: to?.url.href });
		routingSpan = startInactiveSpan({
			name: hasSpanStreamingEnabled(client) ? ROUTER_SPAN_NAME_FALLBACK : "SvelteKit Route Change",
			attributes: {
				[BUGTRACK_OP]: ROUTER,
				[BUGTRACK_ORIGIN]: "auto.ui.sveltekit",
				...navigationInfo
			},
			onlyIfParent: true
		});
	}
	const originalFetch = WINDOW.fetch?.bind(WINDOW);
	if (originalFetch) WINDOW.fetch = (...args) => {
		const navigation = getCurrentNavigation();
		if (navigation) _startNavigation(navigation);
		return originalFetch(...args);
	};
	onNavigationChange((navigation) => {
		if (!navigation) {
			routingSpan?.end();
			routingSpan = void 0;
			activeNavigationId = void 0;
			return;
		}
		_startNavigation(navigation);
	});
}
export { instrumentSvelteKitTracing };

//# sourceMappingURL=svelte5BrowserTracing.js.map