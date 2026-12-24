Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_core_browser = require("@bugtrack/core/browser");
let _bugtrack_svelte = require("@bugtrack/svelte");
let _bugtrack_conventions_attributes = require("@bugtrack/conventions/attributes");
let _bugtrack_conventions_op = require("@bugtrack/conventions/op");
let $app_stores = require("$app/stores");
// src/client/svelte4BrowserTracing.ts
/**
* SvelteKit 2 / Svelte 4 browser tracing (`$app/stores`). Selected at build time, so it's only
* bundled on Kit 2 (where `$app/state` may not exist).
* @internal
*/
function instrumentSvelteKitTracing(client, options) {
	if (options.instrumentPageLoad !== false) _instrumentPageload(client, $app_stores.page);
	if (options.instrumentNavigation !== false) _instrumentNavigations(client, $app_stores.navigating);
}
function _instrumentPageload(client, pageStore) {
	const initialPath = _bugtrack_svelte.WINDOW.location?.pathname;
	const pageloadSpan = (0, _bugtrack_svelte.startBrowserTracingPageLoadSpan)(client, (0, _bugtrack_core_browser._INTERNAL_withCacheOrigin)({
		name: (0, _bugtrack_core.hasSpanStreamingEnabled)(client) ? _bugtrack_core.PAGELOAD_SPAN_NAME_FALLBACK : initialPath,
		attributes: {
			[_bugtrack_conventions_attributes.BUGTRACK_OP]: _bugtrack_conventions_op.PAGELOAD,
			[_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: "auto.pageload.sveltekit",
			[_bugtrack_conventions_attributes.BUGTRACK_SEGMENT_NAME_SOURCE]: "url"
		}
	}, "static"));
	if (!pageloadSpan) return;
	pageStore.subscribe((pageState) => {
		if (!pageState) return;
		const routeId = pageState.route?.id;
		if (routeId) {
			pageloadSpan.updateName(routeId);
			pageloadSpan.setAttributes({
				[_bugtrack_conventions_attributes.BUGTRACK_SEGMENT_NAME_SOURCE]: "route",
				[_bugtrack_conventions_attributes.URL_TEMPLATE]: routeId
			});
			(0, _bugtrack_svelte.getCurrentScope)().setTransactionName(routeId);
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
		const rawRouteOrigin = from?.url.pathname || _bugtrack_svelte.WINDOW.location?.pathname;
		const rawRouteDestination = to?.url.pathname;
		if (rawRouteOrigin === rawRouteDestination) return;
		const parameterizedRouteOrigin = from?.route.id;
		const parameterizedRouteDestination = to?.route.id;
		if (routingSpan) routingSpan.end();
		const navigationInfo = {
			[_bugtrack_conventions_attributes.BUGTRACK_SVELTEKIT_NAVIGATION_TYPE]: navigation.type,
			[_bugtrack_conventions_attributes.BUGTRACK_SVELTEKIT_NAVIGATION_FROM]: parameterizedRouteOrigin || void 0,
			[_bugtrack_conventions_attributes.BUGTRACK_SVELTEKIT_NAVIGATION_TO]: parameterizedRouteDestination || void 0
		};
		(0, _bugtrack_svelte.startBrowserTracingNavigationSpan)(client, {
			name: parameterizedRouteDestination || ((0, _bugtrack_core.hasSpanStreamingEnabled)(client) ? _bugtrack_core.NAVIGATION_SPAN_NAME_FALLBACK : rawRouteDestination || "unknown"),
			attributes: {
				[_bugtrack_conventions_attributes.BUGTRACK_OP]: _bugtrack_conventions_op.NAVIGATION,
				[_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: "auto.navigation.sveltekit",
				[_bugtrack_conventions_attributes.BUGTRACK_SEGMENT_NAME_SOURCE]: parameterizedRouteDestination ? "route" : "url",
				...parameterizedRouteDestination && { [_bugtrack_conventions_attributes.URL_TEMPLATE]: parameterizedRouteDestination },
				...navigationInfo
			}
		}, { url: to?.url.href });
		routingSpan = (0, _bugtrack_svelte.startInactiveSpan)({
			name: (0, _bugtrack_core.hasSpanStreamingEnabled)(client) ? _bugtrack_core.ROUTER_SPAN_NAME_FALLBACK : "SvelteKit Route Change",
			attributes: {
				[_bugtrack_conventions_attributes.BUGTRACK_OP]: _bugtrack_conventions_op.ROUTER,
				[_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: "auto.ui.sveltekit",
				...navigationInfo
			},
			onlyIfParent: true
		});
	});
}
exports.instrumentSvelteKitTracing = instrumentSvelteKitTracing;

//# sourceMappingURL=svelte4BrowserTracing.js.map