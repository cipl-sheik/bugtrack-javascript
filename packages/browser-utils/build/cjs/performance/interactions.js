let _bugtrack_conventions_attributes = require("@bugtrack/conventions/attributes");
let _bugtrack_conventions_op = require("@bugtrack/conventions/op");
let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_core_browser = require("@bugtrack/core/browser");
const require_debug_build = require("../debug-build.js");
const require_htmlTreeAsString = require("../htmlTreeAsString.js");
const require_performanceObserver = require("../instrumentation/performanceObserver.js");
require("../web-vitals/inp.js");
const require_isBotUserAgent = require("../isBotUserAgent.js");
const require_types = require("../types.js");
const require_utils = require("./utils.js");
const require_component_name = require("../component-name.js");
// src/performance/interactions.ts
const INTEGRATION_NAME = "Interactions";
const _interactionsIntegration = ((options = {}) => {
	return {
		name: INTEGRATION_NAME,
		setup(client) {
			if (require_isBotUserAgent.isBotUserAgent()) return;
			const latestRoute = {
				name: void 0,
				source: void 0,
				routeId: void 0,
				urlTemplate: void 0,
				httpRoute: void 0,
				urlPath: void 0,
				urlFull: void 0
			};
			let inflightRouteSpan;
			function trackRoute(span) {
				const { name, attributes } = (0, _bugtrack_core.spanToJSON)(span);
				latestRoute.name = name;
				latestRoute.source = attributes[_bugtrack_conventions_attributes.BUGTRACK_SOURCE] || attributes[_bugtrack_conventions_attributes.BUGTRACK_SEGMENT_NAME_SOURCE];
				latestRoute.routeId = attributes[_bugtrack_conventions_attributes.ROUTER_NAVIGATION_ROUTE_ID];
				latestRoute.urlTemplate = attributes[_bugtrack_conventions_attributes.URL_TEMPLATE];
				latestRoute.httpRoute = attributes[_bugtrack_conventions_attributes.HTTP_ROUTE];
				latestRoute.urlPath = attributes[_bugtrack_conventions_attributes.URL_PATH];
				latestRoute.urlFull = attributes[_bugtrack_conventions_attributes.URL_FULL];
			}
			client.on("spanStart", (span) => {
				if (isRouteSpan(span)) {
					inflightRouteSpan = span;
					trackRoute(span);
				}
			});
			client.on("spanEnd", (span) => {
				if (span !== inflightRouteSpan) return;
				inflightRouteSpan = void 0;
				trackRoute(span);
			});
			registerInteractionListener(client, latestRoute, () => inflightRouteSpan, options);
			trackInteractionsAsSpans(client);
		}
	};
});
/**
* Traces clicks on the page.
*
* Clicks during a pageload or navigation are added to that pageload or navigation. Clicks that happen afterwards are
* recorded on their own, named after the current route, and include the requests and other work they trigger.
*
* Important: This integration is experimental and can produce noisy data. It requires `browserTracingIntegration`
* (or another source of pageload and navigation spans) to know which route a click belongs to.
*
* @example
* ```ts
* BugTrack.init({
*   integrations: [BugTrack.browserTracingIntegration(), BugTrack.interactionsIntegration()],
* });
* ```
*/
const interactionsIntegration = (0, _bugtrack_core.defineIntegration)(_interactionsIntegration);
function isRouteSpan(span) {
	if ((0, _bugtrack_core.getRootSpan)(span) !== span) return false;
	const op = (0, _bugtrack_core.spanToJSON)(span).attributes[_bugtrack_conventions_attributes.BUGTRACK_OP];
	return op === "pageload" || op === "navigation";
}
function registerInteractionListener(client, latestRoute, getInflightRouteSpan, idleSpanOptions) {
	if (!require_types.WINDOW.document) return;
	let inflightInteractionSpan;
	addEventListener("click", () => {
		if (getInflightRouteSpan()) {
			require_debug_build.DEBUG_BUILD && _bugtrack_core.debug.warn(`[Tracing] Did not create ${_bugtrack_conventions_op.UI_ACTION_CLICK} span because a pageload or navigation span is in progress.`);
			return;
		}
		if (inflightInteractionSpan) {
			inflightInteractionSpan.setAttribute(_bugtrack_conventions_attributes.BUGTRACK_IDLE_SPAN_FINISH_REASON, "interactionInterrupted");
			inflightInteractionSpan.end();
			inflightInteractionSpan = void 0;
		}
		if (!latestRoute.name) {
			require_debug_build.DEBUG_BUILD && _bugtrack_core.debug.warn(`[Tracing] Did not create ${_bugtrack_conventions_op.UI_ACTION_CLICK} span because the latest route name is missing.`);
			return;
		}
		const hasSpanStreaming = (0, _bugtrack_core.hasSpanStreamingEnabled)(client);
		const routeName = latestRoute.routeId || latestRoute.urlTemplate || latestRoute.httpRoute;
		const streamedName = routeName || _bugtrack_core.UI_ACTION_CLICK_SPAN_NAME_FALLBACK;
		const streamedNameSource = !routeName || latestRoute.routeId ? "custom" : "route";
		inflightInteractionSpan = (0, _bugtrack_core_browser.startIdleSpan)({
			name: hasSpanStreaming ? streamedName : latestRoute.name,
			attributes: {
				[_bugtrack_conventions_attributes.BUGTRACK_OP]: _bugtrack_conventions_op.UI_ACTION_CLICK,
				[_bugtrack_conventions_attributes.BUGTRACK_SEGMENT_NAME_SOURCE]: hasSpanStreaming ? streamedNameSource : latestRoute.source || "url",
				[_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: "auto.browser.interactions",
				...hasSpanStreaming && { [_bugtrack_conventions_attributes.BUGTRACK_SEGMENT_NAME]: streamedName },
				[_bugtrack_conventions_attributes.ROUTER_NAVIGATION_ROUTE_ID]: latestRoute.routeId,
				[_bugtrack_conventions_attributes.URL_TEMPLATE]: latestRoute.urlTemplate,
				[_bugtrack_conventions_attributes.HTTP_ROUTE]: latestRoute.httpRoute,
				[_bugtrack_conventions_attributes.URL_PATH]: latestRoute.urlPath,
				...latestRoute.urlFull && { [_bugtrack_conventions_attributes.URL_FULL]: (0, _bugtrack_core.filterCollectedUrl)(latestRoute.urlFull) }
			}
		}, idleSpanOptions);
	}, { capture: true });
}
/**
* Record the browser's `event` timing entries for clicks as spans on the currently active span.
*/
function trackInteractionsAsSpans(client) {
	require_performanceObserver.addPerformanceInstrumentationHandler("event", ({ entries }) => {
		const parent = (0, _bugtrack_core.getActiveSpan)();
		if (!parent) return;
		for (const entry of entries) if (entry.name === "click") {
			const startTime = (0, _bugtrack_core._INTERNAL_performanceTimeToSeconds)(entry.startTime);
			if (!startTime) continue;
			const duration = require_utils.msToSec(entry.duration);
			const selector = require_htmlTreeAsString.htmlTreeAsString(entry.target);
			const componentName = require_component_name.getComponentName(entry.target);
			const spanOptions = {
				name: (0, _bugtrack_core.hasSpanStreamingEnabled)(client) ? componentName || _bugtrack_core.UI_INTERACTION_CLICK_SPAN_NAME_FALLBACK : selector,
				startTime,
				attributes: {
					[_bugtrack_conventions_attributes.BUGTRACK_OP]: _bugtrack_conventions_op.UI_INTERACTION_CLICK,
					[_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: "auto.browser.interactions",
					...selector && selector !== "<unknown>" && { [_bugtrack_conventions_attributes.BROWSER_WEB_VITAL_INP_TARGET]: selector }
				}
			};
			if (componentName) spanOptions.attributes[_bugtrack_conventions_attributes.UI_COMPONENT_NAME] = componentName;
			require_utils.startAndEndSpan(parent, startTime, startTime + duration, spanOptions);
		}
	});
}
exports.interactionsIntegration = interactionsIntegration;

//# sourceMappingURL=interactions.js.map