import { PAGELOAD_SPAN_NAME_FALLBACK, debug, extractTraceparentData, hasSpanStreamingEnabled, parseBaggageHeader } from "@bugtrack/core";
import { WINDOW, startBrowserTracingPageLoadSpan } from "@bugtrack/react";
import { DEBUG_BUILD } from "../../common/debug-build.js";
import { BUGTRACK_OP, BUGTRACK_ORIGIN, BUGTRACK_SEGMENT_NAME_SOURCE, URL_TEMPLATE } from "@bugtrack/conventions/attributes";
import { PAGELOAD } from "@bugtrack/conventions/op";
import { getServerTimingEntry } from "./traceMetaTags.js";
// src/client/routing/pagesRouterRoutingInstrumentation.ts
const globalObject = WINDOW;
/**
* Every Next.js page (static and dynamic ones) comes with a script tag with the id "__NEXT_DATA__". This script tag
* contains a JSON object with data that was either generated at build time for static pages (`getStaticProps`), or at
* runtime with data fetchers like `getServerSideProps.`.
*
* We can use this information to:
* - Always get the parameterized route we're in when loading a page.
* - Send trace information (trace-id, baggage) from the server to the client.
*
* This function extracts this information.
*/
function extractNextDataTagInformation() {
	let nextData;
	const nextDataTag = globalObject.document.getElementById("__NEXT_DATA__");
	if (nextDataTag?.innerHTML) try {
		nextData = JSON.parse(nextDataTag.innerHTML);
	} catch {
		DEBUG_BUILD && debug.warn("Could not extract __NEXT_DATA__");
	}
	if (!nextData) return {};
	const nextDataTagInfo = {};
	const { page, query, props } = nextData;
	nextDataTagInfo.route = page;
	nextDataTagInfo.params = query;
	if (props?.pageProps) {
		nextDataTagInfo.bugtrackTrace = props.pageProps._bugtrackTraceData;
		nextDataTagInfo.baggage = props.pageProps._bugtrackBaggage;
	}
	return nextDataTagInfo;
}
/**
* Instruments the Next.js pages router for pageloads.
* Only supported for client side routing. Works for Next >= 10.
*
* Leverages the SingletonRouter from the `next/router` to
* generate pageload/navigation transactions and parameterize
* transaction names.
*/
function pagesRouterInstrumentPageLoad(client) {
	const { route, params, bugtrackTrace, baggage } = extractNextDataTagInformation();
	const parsedBaggage = parseBaggageHeader(baggage);
	let name = route || (hasSpanStreamingEnabled(client) ? PAGELOAD_SPAN_NAME_FALLBACK : globalObject.location.pathname);
	if (parsedBaggage?.["bugtrack-transaction"] && name === "/_error") {
		name = parsedBaggage["bugtrack-transaction"];
		name = name.replace(/^(GET|POST|PUT|DELETE|PATCH|HEAD|OPTIONS|TRACE|CONNECT)\s+/i, "");
	}
	startBrowserTracingPageLoadSpan(client, {
		name,
		attributes: {
			[BUGTRACK_OP]: PAGELOAD,
			[BUGTRACK_ORIGIN]: "auto.pageload.nextjs.pages_router_instrumentation",
			[BUGTRACK_SEGMENT_NAME_SOURCE]: route ? "route" : "url",
			[URL_TEMPLATE]: route,
			...params && { ...params }
		}
	}, getForeignTraceMetaTags(bugtrackTrace || getServerTimingEntry("bugtrack-trace")?.description) ?? {
		bugtrackTrace,
		baggage
	});
}
/**
* Finds `bugtrack-trace` and `baggage` meta tags that belong to another trace than the one of the server
* request. Next.js renders the trace of the request into the same kind of tags, so a
* tag is only known to come from somewhere else, e.g. from a mobile SDK that wants its WebView to
* continue the trace of the app, when its trace ID differs.
*/
function getForeignTraceMetaTags(serverBugTrackTrace) {
	const serverTraceId = extractTraceparentData(serverBugTrackTrace)?.traceId;
	if (!serverTraceId) return;
	const metaContents = (name) => Array.from(globalObject.document.querySelectorAll(`meta[name="${name}"]`)).map((tag) => tag.getAttribute("content")).filter((content) => !!content);
	for (const bugtrackTrace of metaContents("bugtrack-trace")) {
		const traceId = extractTraceparentData(bugtrackTrace)?.traceId;
		if (!traceId || traceId === serverTraceId) continue;
		const baggage = metaContents("baggage").find((value) => parseBaggageHeader(value)?.["bugtrack-trace_id"] === traceId);
		if (baggage) return {
			bugtrackTrace,
			baggage
		};
	}
}
/**
* Matches a pathname against the Pages Router build manifest, e.g. `/users/1` -> `/users/[id]`.
*
* Expects a pathname without `basePath`, which is what Next reports internally.
*/
function getNextRouteFromPathname(pathname) {
	const pageRoutes = globalObject.__BUILD_MANIFEST?.sortedPages;
	if (!pageRoutes) return;
	return pageRoutes.find((route) => {
		const routeRegExp = convertNextRouteToRegExp(route);
		return pathname.match(routeRegExp);
	});
}
/**
* Converts a Next.js style route to a regular expression that matches on pathnames (no query params or URL fragments).
*
* In general this involves replacing any instances of square brackets in a route with a wildcard:
* e.g. "/users/[id]/info" becomes /\/users\/([^/]+?)\/info/
*
* Some additional edgecases need to be considered:
* - All routes have an optional slash at the end, meaning users can navigate to "/users/[id]/info" or
*   "/users/[id]/info/" - both will be resolved to "/users/[id]/info".
* - Non-optional "catchall"s at the end of a route must be considered when matching (e.g. "/users/[...params]").
* - Optional "catchall"s at the end of a route must be considered when matching (e.g. "/users/[[...params]]").
*
* @param route A Next.js style route as it is found in `global.__BUILD_MANIFEST.sortedPages`
*/
function convertNextRouteToRegExp(route) {
	const routeParts = route.split("/");
	let optionalCatchallWildcardRegex = "";
	if (routeParts[routeParts.length - 1]?.match(/^\[\[\.\.\..+\]\]$/)) {
		routeParts.pop();
		optionalCatchallWildcardRegex = "(?:/(.+?))?";
	}
	const rejoinedRouteParts = routeParts.map((routePart) => routePart.replace(/^\[\.\.\..+\]$/, "(.+?)").replace(/^\[.*\]$/, "([^/]+?)")).join("/");
	return new RegExp(`^${rejoinedRouteParts}${optionalCatchallWildcardRegex}(?:/)?$`);
}
export { getNextRouteFromPathname, pagesRouterInstrumentPageLoad };

//# sourceMappingURL=pagesRouterRoutingInstrumentation.js.map