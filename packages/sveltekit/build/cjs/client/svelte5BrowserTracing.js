Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_core_browser = require("@bugtrack/core/browser");
let _bugtrack_svelte = require("@bugtrack/svelte");
let _bugtrack_conventions_attributes = require("@bugtrack/conventions/attributes");
let _bugtrack_conventions_op = require("@bugtrack/conventions/op");
const require_navigationState_svelte = require("./navigationState.svelte.js");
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
	const initialPath = _bugtrack_svelte.WINDOW.location?.pathname;
	const pageLoadSpan = (0, _bugtrack_svelte.startBrowserTracingPageLoadSpan)(client, (0, _bugtrack_core_browser._INTERNAL_withCacheOrigin)({
		name: (0, _bugtrack_core.hasSpanStreamingEnabled)(client) ? _bugtrack_core.PAGELOAD_SPAN_NAME_FALLBACK : initialPath,
		attributes: {
			[_bugtrack_conventions_attributes.BUGTRACK_OP]: _bugtrack_conventions_op.PAGELOAD,
			[_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: "auto.pageload.sveltekit",
			[_bugtrack_conventions_attributes.BUGTRACK_SEGMENT_NAME_SOURCE]: "url"
		}
	}, "static"));
	if (!pageLoadSpan) return;
	require_navigationState_svelte.onPageRouteChange((routeId) => {
		if (routeId) {
			pageLoadSpan.updateName(routeId);
			pageLoadSpan.setAttributes({
				[_bugtrack_conventions_attributes.BUGTRACK_SEGMENT_NAME_SOURCE]: "route",
				[_bugtrack_conventions_attributes.URL_TEMPLATE]: routeId
			});
			(0, _bugtrack_svelte.getCurrentScope)().setTransactionName(routeId);
		}
	});
}
function _instrumentNavigations(client) {
	let routingSpan;
	let activeNavigationId;
	function _startNavigation(navigation) {
		const from = navigation.from;
		const to = navigation.to;
		const rawRouteOrigin = from?.url.pathname || _bugtrack_svelte.WINDOW.location?.pathname;
		const rawRouteDestination = to?.url.pathname;
		if (rawRouteOrigin === rawRouteDestination) return;
		const navigationId = to?.url.href;
		if (navigationId && navigationId === activeNavigationId) return;
		activeNavigationId = navigationId;
		const parameterizedRouteOrigin = from?.route.id;
		const parameterizedRouteDestination = to?.route.id;
		routingSpan?.end();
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
	}
	const originalFetch = _bugtrack_svelte.WINDOW.fetch?.bind(_bugtrack_svelte.WINDOW);
	if (originalFetch) _bugtrack_svelte.WINDOW.fetch = (...args) => {
		const navigation = require_navigationState_svelte.getCurrentNavigation();
		if (navigation) _startNavigation(navigation);
		return originalFetch(...args);
	};
	require_navigationState_svelte.onNavigationChange((navigation) => {
		if (!navigation) {
			routingSpan?.end();
			routingSpan = void 0;
			activeNavigationId = void 0;
			return;
		}
		_startNavigation(navigation);
	});
}
exports.instrumentSvelteKitTracing = instrumentSvelteKitTracing;

//# sourceMappingURL=svelte5BrowserTracing.js.map