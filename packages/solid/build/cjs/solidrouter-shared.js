let _bugtrack_browser = require("@bugtrack/browser");
let _bugtrack_conventions_attributes = require("@bugtrack/conventions/attributes");
let _bugtrack_conventions_op = require("@bugtrack/conventions/op");
let _bugtrack_core = require("@bugtrack/core");
// src/solidrouter-shared.ts
const CLIENTS_WITH_INSTRUMENT_NAVIGATION = /* @__PURE__ */ new WeakSet();
function locationToSpanUrlAttributes(pathname, search = "", hash = "") {
	const pathWithSearch = `${pathname}${search}${hash}`;
	return {
		[_bugtrack_conventions_attributes.URL_PATH]: pathname,
		[_bugtrack_conventions_attributes.URL_FULL]: (0, _bugtrack_core.filterCollectedUrl)((0, _bugtrack_browser.getAbsoluteUrl)(pathWithSearch))
	};
}
function handleNavigation(location, isHistoryTraversal) {
	const client = (0, _bugtrack_core.getClient)();
	if (!client || !CLIENTS_WITH_INSTRUMENT_NAVIGATION.has(client)) return;
	const { name } = client.getSdkMetadata()?.sdk || {};
	const framework = name?.includes("solidstart") ? "solidstart" : "solid";
	(0, _bugtrack_browser.startBrowserTracingNavigationSpan)(client, {
		name: (0, _bugtrack_core.hasSpanStreamingEnabled)(client) ? _bugtrack_core.NAVIGATION_SPAN_NAME_FALLBACK : location,
		attributes: {
			[_bugtrack_conventions_attributes.BUGTRACK_OP]: _bugtrack_conventions_op.NAVIGATION,
			[_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: `auto.navigation.${framework}.solidrouter`,
			[_bugtrack_conventions_attributes.BUGTRACK_SEGMENT_NAME_SOURCE]: "url"
		}
	}, isHistoryTraversal ? void 0 : { url: (0, _bugtrack_browser.getAbsoluteUrl)(location) });
}
function getActiveRootSpan() {
	const span = (0, _bugtrack_browser.getActiveSpan)();
	return span ? (0, _bugtrack_browser.getRootSpan)(span) : void 0;
}
/**
* Starts navigation spans and names the active root span after the matched route.
* The router wrappers call `onBeforeLeave` from `useBeforeLeave` and `onRouteChange` from an effect
* that tracks the location and the route matches.
*/
function createRouterSpanUpdater() {
	let pendingNavigationTarget;
	let historyTraversalSpanName;
	return {
		onBeforeLeave(to) {
			const isHistoryTraversal = typeof to === "number";
			const location = String(to);
			pendingNavigationTarget = isHistoryTraversal ? void 0 : location;
			historyTraversalSpanName = isHistoryTraversal ? location : void 0;
			handleNavigation(location, isHistoryTraversal);
		},
		onRouteChange(location, matches) {
			const name = location.pathname;
			const rootSpan = getActiveRootSpan();
			if (!rootSpan) return;
			if (pendingNavigationTarget && name !== pendingNavigationTarget) return;
			pendingNavigationTarget = void 0;
			const lastMatch = matches[matches.length - 1];
			const urlAttributes = locationToSpanUrlAttributes(name, location.search, location.hash);
			if (lastMatch) {
				const parametrizedRoute = lastMatch.route.pattern || name;
				rootSpan.updateName(parametrizedRoute);
				rootSpan.setAttributes({
					[_bugtrack_conventions_attributes.BUGTRACK_SEGMENT_NAME_SOURCE]: "route",
					[_bugtrack_conventions_attributes.URL_TEMPLATE]: parametrizedRoute,
					...urlAttributes
				});
				for (const [key, value] of Object.entries(lastMatch.params)) if (value !== void 0) {
					rootSpan.setAttribute(`${_bugtrack_conventions_attributes.URL_PATH_PARAMETER_KEY_BASE}.${key}`, value);
					rootSpan.setAttribute(`${_bugtrack_conventions_attributes.PARAMS_KEY_BASE}.${key}`, value);
				}
			} else {
				const { attributes, name: spanName } = (0, _bugtrack_browser.spanToJSON)(rootSpan);
				if (attributes[_bugtrack_conventions_attributes.BUGTRACK_OP] === _bugtrack_conventions_op.NAVIGATION && spanName === historyTraversalSpanName) rootSpan.updateName(name);
				rootSpan.setAttributes({
					[_bugtrack_conventions_attributes.BUGTRACK_SEGMENT_NAME_SOURCE]: "url",
					...urlAttributes
				});
			}
			historyTraversalSpanName = void 0;
		}
	};
}
function _solidRouterBrowserTracingIntegration(options = {}) {
	const integration = (0, _bugtrack_browser.browserTracingIntegration)({
		...options,
		instrumentNavigation: false
	});
	const { instrumentNavigation = true } = options;
	return {
		...integration,
		afterAllSetup(client) {
			integration.afterAllSetup(client);
			if (instrumentNavigation) CLIENTS_WITH_INSTRUMENT_NAVIGATION.add(client);
		}
	};
}
/**
* A browser tracing integration that uses Solid Router to instrument navigations.
*/
const solidRouterBrowserTracingIntegration = (0, _bugtrack_core.defineIntegration)(_solidRouterBrowserTracingIntegration);
exports.createRouterSpanUpdater = createRouterSpanUpdater;
exports.solidRouterBrowserTracingIntegration = solidRouterBrowserTracingIntegration;

//# sourceMappingURL=solidrouter-shared.js.map