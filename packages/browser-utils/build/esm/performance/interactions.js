import { BROWSER_WEB_VITAL_INP_TARGET, BUGTRACK_IDLE_SPAN_FINISH_REASON, BUGTRACK_OP, BUGTRACK_ORIGIN, BUGTRACK_SEGMENT_NAME, BUGTRACK_SEGMENT_NAME_SOURCE, BUGTRACK_SOURCE, HTTP_ROUTE, ROUTER_NAVIGATION_ROUTE_ID, UI_COMPONENT_NAME, URL_FULL, URL_PATH, URL_TEMPLATE } from "@bugtrack/conventions/attributes";
import { UI_ACTION_CLICK, UI_INTERACTION_CLICK } from "@bugtrack/conventions/op";
import { UI_ACTION_CLICK_SPAN_NAME_FALLBACK, UI_INTERACTION_CLICK_SPAN_NAME_FALLBACK, _INTERNAL_performanceTimeToSeconds, debug, defineIntegration, filterCollectedUrl, getActiveSpan, getRootSpan, hasSpanStreamingEnabled, spanToJSON } from "@bugtrack/core";
import { startIdleSpan } from "@bugtrack/core/browser";
import { DEBUG_BUILD } from "../debug-build.js";
import { htmlTreeAsString } from "../htmlTreeAsString.js";
import { addPerformanceInstrumentationHandler } from "../instrumentation/performanceObserver.js";
import "../web-vitals/inp.js";
import { isBotUserAgent } from "../isBotUserAgent.js";
import { WINDOW } from "../types.js";
import { msToSec, startAndEndSpan } from "./utils.js";
import { getComponentName } from "../component-name.js";
// src/performance/interactions.ts
const INTEGRATION_NAME = "Interactions";
const _interactionsIntegration = ((options = {}) => {
	return {
		name: INTEGRATION_NAME,
		setup(client) {
			if (isBotUserAgent()) return;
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
				const { name, attributes } = spanToJSON(span);
				latestRoute.name = name;
				latestRoute.source = attributes[BUGTRACK_SOURCE] || attributes[BUGTRACK_SEGMENT_NAME_SOURCE];
				latestRoute.routeId = attributes[ROUTER_NAVIGATION_ROUTE_ID];
				latestRoute.urlTemplate = attributes[URL_TEMPLATE];
				latestRoute.httpRoute = attributes[HTTP_ROUTE];
				latestRoute.urlPath = attributes[URL_PATH];
				latestRoute.urlFull = attributes[URL_FULL];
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
const interactionsIntegration = defineIntegration(_interactionsIntegration);
function isRouteSpan(span) {
	if (getRootSpan(span) !== span) return false;
	const op = spanToJSON(span).attributes[BUGTRACK_OP];
	return op === "pageload" || op === "navigation";
}
function registerInteractionListener(client, latestRoute, getInflightRouteSpan, idleSpanOptions) {
	if (!WINDOW.document) return;
	let inflightInteractionSpan;
	addEventListener("click", () => {
		if (getInflightRouteSpan()) {
			DEBUG_BUILD && debug.warn(`[Tracing] Did not create ${UI_ACTION_CLICK} span because a pageload or navigation span is in progress.`);
			return;
		}
		if (inflightInteractionSpan) {
			inflightInteractionSpan.setAttribute(BUGTRACK_IDLE_SPAN_FINISH_REASON, "interactionInterrupted");
			inflightInteractionSpan.end();
			inflightInteractionSpan = void 0;
		}
		if (!latestRoute.name) {
			DEBUG_BUILD && debug.warn(`[Tracing] Did not create ${UI_ACTION_CLICK} span because the latest route name is missing.`);
			return;
		}
		const hasSpanStreaming = hasSpanStreamingEnabled(client);
		const routeName = latestRoute.routeId || latestRoute.urlTemplate || latestRoute.httpRoute;
		const streamedName = routeName || UI_ACTION_CLICK_SPAN_NAME_FALLBACK;
		const streamedNameSource = !routeName || latestRoute.routeId ? "custom" : "route";
		inflightInteractionSpan = startIdleSpan({
			name: hasSpanStreaming ? streamedName : latestRoute.name,
			attributes: {
				[BUGTRACK_OP]: UI_ACTION_CLICK,
				[BUGTRACK_SEGMENT_NAME_SOURCE]: hasSpanStreaming ? streamedNameSource : latestRoute.source || "url",
				[BUGTRACK_ORIGIN]: "auto.browser.interactions",
				...hasSpanStreaming && { [BUGTRACK_SEGMENT_NAME]: streamedName },
				[ROUTER_NAVIGATION_ROUTE_ID]: latestRoute.routeId,
				[URL_TEMPLATE]: latestRoute.urlTemplate,
				[HTTP_ROUTE]: latestRoute.httpRoute,
				[URL_PATH]: latestRoute.urlPath,
				...latestRoute.urlFull && { [URL_FULL]: filterCollectedUrl(latestRoute.urlFull) }
			}
		}, idleSpanOptions);
	}, { capture: true });
}
/**
* Record the browser's `event` timing entries for clicks as spans on the currently active span.
*/
function trackInteractionsAsSpans(client) {
	addPerformanceInstrumentationHandler("event", ({ entries }) => {
		const parent = getActiveSpan();
		if (!parent) return;
		for (const entry of entries) if (entry.name === "click") {
			const startTime = _INTERNAL_performanceTimeToSeconds(entry.startTime);
			if (!startTime) continue;
			const duration = msToSec(entry.duration);
			const selector = htmlTreeAsString(entry.target);
			const componentName = getComponentName(entry.target);
			const spanOptions = {
				name: hasSpanStreamingEnabled(client) ? componentName || UI_INTERACTION_CLICK_SPAN_NAME_FALLBACK : selector,
				startTime,
				attributes: {
					[BUGTRACK_OP]: UI_INTERACTION_CLICK,
					[BUGTRACK_ORIGIN]: "auto.browser.interactions",
					...selector && selector !== "<unknown>" && { [BROWSER_WEB_VITAL_INP_TARGET]: selector }
				}
			};
			if (componentName) spanOptions.attributes[UI_COMPONENT_NAME] = componentName;
			startAndEndSpan(parent, startTime, startTime + duration, spanOptions);
		}
	});
}
export { interactionsIntegration };

//# sourceMappingURL=interactions.js.map