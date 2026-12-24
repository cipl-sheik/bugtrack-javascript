let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_react = require("@bugtrack/react");
const require_debug_build = require("../../common/debug-build.js");
let _bugtrack_conventions_attributes = require("@bugtrack/conventions/attributes");
let _bugtrack_conventions_op = require("@bugtrack/conventions/op");
const require_traceMetaTags = require("./traceMetaTags.js");
// src/client/routing/pagesRouterRoutingInstrumentation.ts
const globalObject = _bugtrack_react.WINDOW;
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
		require_debug_build.DEBUG_BUILD && _bugtrack_core.debug.warn("Could not extract __NEXT_DATA__");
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
	const parsedBaggage = (0, _bugtrack_core.parseBaggageHeader)(baggage);
	let name = route || ((0, _bugtrack_core.hasSpanStreamingEnabled)(client) ? _bugtrack_core.PAGELOAD_SPAN_NAME_FALLBACK : globalObject.location.pathname);
	if (parsedBaggage?.["bugtrack-transaction"] && name === "/_error") {
		name = parsedBaggage["bugtrack-transaction"];
		name = name.replace(/^(GET|POST|PUT|DELETE|PATCH|HEAD|OPTIONS|TRACE|CONNECT)\s+/i, "");
	}
	(0, _bugtrack_react.startBrowserTracingPageLoadSpan)(client, {
		name,
		attributes: {
			[_bugtrack_conventions_attributes.BUGTRACK_OP]: _bugtrack_conventions_op.PAGELOAD,
			[_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: "auto.pageload.nextjs.pages_router_instrumentation",
			[_bugtrack_conventions_attributes.BUGTRACK_SEGMENT_NAME_SOURCE]: route ? "route" : "url",
			[_bugtrack_conventions_attributes.URL_TEMPLATE]: route,
			...params && { ...params }
		}
	}, getForeignTraceMetaTags(bugtrackTrace || require_traceMetaTags.getServerTimingEntry("bugtrack-trace")?.description) ?? {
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
	const serverTraceId = (0, _bugtrack_core.extractTraceparentData)(serverBugTrackTrace)?.traceId;
	if (!serverTraceId) return;
	const metaContents = (name) => Array.from(globalObject.document.querySelectorAll(`meta[name="${name}"]`)).map((tag) => tag.getAttribute("content")).filter((content) => !!content);
	for (const bugtrackTrace of metaContents("bugtrack-trace")) {
		const traceId = (0, _bugtrack_core.extractTraceparentData)(bugtrackTrace)?.traceId;
		if (!traceId || traceId === serverTraceId) continue;
		const baggage = metaContents("baggage").find((value) => (0, _bugtrack_core.parseBaggageHeader)(value)?.["bugtrack-trace_id"] === traceId);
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
exports.getNextRouteFromPathname = getNextRouteFromPathname;
exports.pagesRouterInstrumentPageLoad = pagesRouterInstrumentPageLoad;

//# sourceMappingURL=pagesRouterRoutingInstrumentation.js.map