import { NAVIGATION_SPAN_NAME_FALLBACK, PAGELOAD_SPAN_NAME_FALLBACK, ROUTER_SPAN_NAME_FALLBACK, hasSpanStreamingEnabled } from "@bugtrack/core";
import { _INTERNAL_withCacheOrigin } from "@bugtrack/core/browser";
import { WINDOW, getCurrentScope as getCurrentScope$1, startBrowserTracingNavigationSpan, startBrowserTracingPageLoadSpan, startInactiveSpan } from "@bugtrack/svelte";
import { BUGTRACK_OP, BUGTRACK_ORIGIN, BUGTRACK_SEGMENT_NAME_SOURCE, BUGTRACK_SVELTEKIT_NAVIGATION_FROM, BUGTRACK_SVELTEKIT_NAVIGATION_TO, BUGTRACK_SVELTEKIT_NAVIGATION_TYPE, URL_TEMPLATE } from "@bugtrack/conventions/attributes";
import { NAVIGATION, PAGELOAD, ROUTER } from "@bugtrack/conventions/op";
import { navigating, page } from "$app/stores";
// src/client/svelte4BrowserTracing.ts
/**
* SvelteKit 2 / Svelte 4 browser tracing (`$app/stores`). Selected at build time, so it's only
* bundled on Kit 2 (where `$app/state` may not exist).
* @internal
*/
function instrumentSvelteKitTracing(client, options) {
	if (options.instrumentPageLoad !== false) _instrumentPageload(client, page);
	if (options.instrumentNavigation !== false) _instrumentNavigations(client, navigating);
}
function _instrumentPageload(client, pageStore) {
	const initialPath = WINDOW.location?.pathname;
	const pageloadSpan = startBrowserTracingPageLoadSpan(client, _INTERNAL_withCacheOrigin({
		name: hasSpanStreamingEnabled(client) ? PAGELOAD_SPAN_NAME_FALLBACK : initialPath,
		attributes: {
			[BUGTRACK_OP]: PAGELOAD,
			[BUGTRACK_ORIGIN]: "auto.pageload.sveltekit",
			[BUGTRACK_SEGMENT_NAME_SOURCE]: "url"
		}
	}, "static"));
	if (!pageloadSpan) return;
	pageStore.subscribe((pageState) => {
		if (!pageState) return;
		const routeId = pageState.route?.id;
		if (routeId) {
			pageloadSpan.updateName(routeId);
			pageloadSpan.setAttributes({
				[BUGTRACK_SEGMENT_NAME_SOURCE]: "route",
				[URL_TEMPLATE]: routeId
			});
			getCurrentScope$1().setTransactionName(routeId);
		}
	});
}
/**
* Use the `navigating` store to start a transaction on navigations.
*/
function _instrumentNavigations(client, navigatingStore) {
	let routingSpan;
	navigatingStore.subscribe((navigation) => {
		if (!navigation) {
			if (routingSpan) {
				routingSpan.end();
				routingSpan = void 0;
			}
			return;
		}
		const from = navigation.from;
		const to = navigation.to;
		const rawRouteOrigin = from?.url.pathname || WINDOW.location?.pathname;
		const rawRouteDestination = to?.url.pathname;
		if (rawRouteOrigin === rawRouteDestination) return;
		const parameterizedRouteOrigin = from?.route.id;
		const parameterizedRouteDestination = to?.route.id;
		if (routingSpan) routingSpan.end();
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
	});
}
export { instrumentSvelteKitTracing };

//# sourceMappingURL=svelte4BrowserTracing.js.map