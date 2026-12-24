import { browserTracingIntegration, getAbsoluteUrl, getActiveSpan, getRootSpan, spanToJSON, startBrowserTracingNavigationSpan } from "@bugtrack/browser";
import { BUGTRACK_OP, BUGTRACK_ORIGIN, BUGTRACK_SEGMENT_NAME_SOURCE, PARAMS_KEY_BASE, URL_FULL, URL_PATH, URL_PATH_PARAMETER_KEY_BASE, URL_TEMPLATE } from "@bugtrack/conventions/attributes";
import { NAVIGATION } from "@bugtrack/conventions/op";
import { NAVIGATION_SPAN_NAME_FALLBACK, defineIntegration, filterCollectedUrl, getClient, hasSpanStreamingEnabled } from "@bugtrack/core";
// src/solidrouter-shared.ts
const CLIENTS_WITH_INSTRUMENT_NAVIGATION = /* @__PURE__ */ new WeakSet();
function locationToSpanUrlAttributes(pathname, search = "", hash = "") {
	const pathWithSearch = `${pathname}${search}${hash}`;
	return {
		[URL_PATH]: pathname,
		[URL_FULL]: filterCollectedUrl(getAbsoluteUrl(pathWithSearch))
	};
}
function handleNavigation(location, isHistoryTraversal) {
	const client = getClient();
	if (!client || !CLIENTS_WITH_INSTRUMENT_NAVIGATION.has(client)) return;
	const { name } = client.getSdkMetadata()?.sdk || {};
	const framework = name?.includes("solidstart") ? "solidstart" : "solid";
	startBrowserTracingNavigationSpan(client, {
		name: hasSpanStreamingEnabled(client) ? NAVIGATION_SPAN_NAME_FALLBACK : location,
		attributes: {
			[BUGTRACK_OP]: NAVIGATION,
			[BUGTRACK_ORIGIN]: `auto.navigation.${framework}.solidrouter`,
			[BUGTRACK_SEGMENT_NAME_SOURCE]: "url"
		}
	}, isHistoryTraversal ? void 0 : { url: getAbsoluteUrl(location) });
}
function getActiveRootSpan() {
	const span = getActiveSpan();
	return span ? getRootSpan(span) : void 0;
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
					[BUGTRACK_SEGMENT_NAME_SOURCE]: "route",
					[URL_TEMPLATE]: parametrizedRoute,
					...urlAttributes
				});
				for (const [key, value] of Object.entries(lastMatch.params)) if (value !== void 0) {
					rootSpan.setAttribute(`${URL_PATH_PARAMETER_KEY_BASE}.${key}`, value);
					rootSpan.setAttribute(`${PARAMS_KEY_BASE}.${key}`, value);
				}
			} else {
				const { attributes, name: spanName } = spanToJSON(rootSpan);
				if (attributes[BUGTRACK_OP] === NAVIGATION && spanName === historyTraversalSpanName) rootSpan.updateName(name);
				rootSpan.setAttributes({
					[BUGTRACK_SEGMENT_NAME_SOURCE]: "url",
					...urlAttributes
				});
			}
			historyTraversalSpanName = void 0;
		}
	};
}
function _solidRouterBrowserTracingIntegration(options = {}) {
	const integration = browserTracingIntegration({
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
const solidRouterBrowserTracingIntegration = defineIntegration(_solidRouterBrowserTracingIntegration);
export { createRouterSpanUpdater, solidRouterBrowserTracingIntegration };

//# sourceMappingURL=solidrouter-shared.js.map