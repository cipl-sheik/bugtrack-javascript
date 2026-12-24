import { GLOBAL_OBJ, HTTP_SPAN_NAME_FALLBACK, continueTrace, debug, filterCollectedUrl, getClient, getCurrentScope, getDefaultIsolationScope, getIsolationScope, getTraceMetaTags, hasSpanStreamingEnabled, httpHeadersToSpanAttributes, setHttpStatus, spanToJSON, startSpan, timestampInSeconds, updateSpanName, winterCGHeadersToDict, winterCGRequestToRequestData, withIsolationScope } from "@bugtrack/core";
import { _INTERNAL_getCacheOriginMetaTags, _INTERNAL_getReleaseMetaTag, _INTERNAL_getRootSpanBugTrackTrace, flushIfServerless, handleServedTunnelRequest, setTunnelDefaults } from "@bugtrack/core/server";
import { getTunnelBasePath } from "../common/tunnel.js";
import { DEBUG_BUILD } from "../common/debug-build.js";
import { getTracePropagationData, sendErrorToBugTrack } from "./utils.js";
import { BUGTRACK_OP, BUGTRACK_ORIGIN, BUGTRACK_SEGMENT_NAME_SOURCE, HTTP_REQUEST_METHOD, HTTP_ROUTE, SVELTEKIT_TRACING_ORIGINAL_NAME, URL_FULL, URL_PATH } from "@bugtrack/conventions/attributes";
import { HTTP_SERVER } from "@bugtrack/conventions/op";
// src/server-common/handle.ts
const FETCH_PROXY_SCRIPT = `
    const f = window.fetch;
    if(f){
      window._bugtrackFetchProxy = function(...a){return f(...a)}
      window.fetch = function(...a){return window._bugtrackFetchProxy(...a)}
    }
`;
/**
* Adds BugTrack tracing <meta> tags to the returned html page.
* Adds BugTrack fetch proxy script to the returned html page if enabled in options.
*
* Exported only for testing
*/
function addBugTrackCodeToPage(options) {
	return ({ html }) => {
		const metaTags = getReleaseMetaTag() + getPageMetaTags(html, !!options.isVercelIsrRender, options.requestStart);
		const modifiedHead = `${metaTags ? `<head>\n${metaTags}` : "<head>"}${options.injectFetchProxyScript ? `\n<script>${FETCH_PROXY_SCRIPT}<\/script>` : ""}`;
		return html.replace("<head>", modifiedHead);
	};
}
/**
* The release the build gave us. Unlike the trace meta tags, it's the same for every visitor, so prerendered and
* fallback pages get it too.
*/
function getReleaseMetaTag() {
	const release = GLOBAL_OBJ.__bugtrack_sveltekit_release;
	return release ? _INTERNAL_getReleaseMetaTag(release) : "";
}
/**
* Returns the meta tags for the pageload. A page rendered for this request gets the trace meta tags. A page
* that many visitors get, such as a prerendered or ISR page, gets `bugtrack-cache-origin` instead, so each
* pageload starts its own trace.
*/
function getPageMetaTags(html, isVercelIsrRender, requestStart) {
	if (!isVercelIsrRender && !isSvelteKitBuilding()) return getTraceMetaTags();
	if (!isServerRenderedPage(html)) return "";
	return _INTERNAL_getCacheOriginMetaTags(isVercelIsrRender ? _INTERNAL_getRootSpanBugTrackTrace() : void 0, requestStart);
}
/** Kit writes `node_ids` only if the server rendered content, not for `ssr = false` or the SPA fallback. */
function isServerRenderedPage(html) {
	return html.includes("node_ids:");
}
/**
* `building` from `$app/environment` isn't available here (the SDK is loaded from node_modules at
* runtime), so we rely on `_BUGTRACK_SVELTEKIT_BUILDING`, which our Vite plugin sets during `vite build`
* and SvelteKit copies into the worker it prerenders in.
*/
function isSvelteKitBuilding() {
	return !!(typeof process !== "undefined" && typeof process.env === "object" ? process.env : void 0)?._BUGTRACK_SVELTEKIT_BUILDING;
}
/**
* We only need to inject the fetch proxy script for SvelteKit versions < 2.16.0.
* Exported only for testing.
*/
function isFetchProxyRequired(version) {
	try {
		const [major, minor] = version.trim().replace(/-.*/, "").split(".").map(Number);
		if (major != null && minor != null && (major > 2 || major === 2 && minor >= 16)) return false;
	} catch {}
	return true;
}
async function instrumentHandle({ event, resolve }, options) {
	const requestStart = timestampInSeconds();
	const routeId = event.route?.id;
	const kitRootSpan = event.tracing?.enabled ? event.tracing.root : void 0;
	if (!routeId && !options.handleUnknownRoutes) {
		const res = await resolve(event);
		if (kitRootSpan) setHttpStatus(kitRootSpan, res.status);
		return res;
	}
	if (options.injectFetchProxyScript == null) try {
		const { VERSION } = await import("@sveltejs/kit");
		options.injectFetchProxyScript = isFetchProxyRequired(VERSION);
	} catch {
		options.injectFetchProxyScript = true;
	}
	const routeName = `${event.request.method} ${routeId || event.url.pathname}`;
	if (getIsolationScope() !== getDefaultIsolationScope()) getIsolationScope().setTransactionName(routeName);
	else DEBUG_BUILD && debug.warn("Isolation scope is default isolation scope - skipping setting transactionName");
	const kitTracingEnabled = event.tracing?.enabled;
	const client = getClient();
	const dataCollectionOptions = client?.getDataCollectionOptions();
	try {
		const resolveWithBugTrack = async (bugtrackSpan) => {
			getCurrentScope().setSDKProcessingMetadata({ normalizedRequest: winterCGRequestToRequestData(event.request) });
			if (kitRootSpan) {
				const spanJson = spanToJSON(kitRootSpan);
				const kitRootSpanAttributes = spanJson.attributes;
				const originalName = spanJson.name;
				const kitRoute = kitRootSpanAttributes[HTTP_ROUTE];
				const routeName = typeof kitRoute === "string" ? kitRoute : routeId;
				if (routeName && typeof routeName === "string") updateSpanName(kitRootSpan, `${event.request.method ?? "GET"} ${routeName}`);
				else if (client && hasSpanStreamingEnabled(client)) updateSpanName(kitRootSpan, event.request.method?.toUpperCase() || HTTP_SPAN_NAME_FALLBACK);
				kitRootSpan.setAttributes({
					[BUGTRACK_OP]: HTTP_SERVER,
					[BUGTRACK_ORIGIN]: "auto.http.sveltekit",
					[BUGTRACK_SEGMENT_NAME_SOURCE]: routeName ? "route" : "url",
					[SVELTEKIT_TRACING_ORIGINAL_NAME]: originalName,
					[URL_FULL]: kitRootSpanAttributes[URL_FULL] ?? filterCollectedUrl(event.url.href),
					[URL_PATH]: kitRootSpanAttributes[URL_PATH] ?? event.url.pathname,
					...routeName && { [HTTP_ROUTE]: routeName },
					...dataCollectionOptions ? httpHeadersToSpanAttributes(winterCGHeadersToDict(event.request.headers), dataCollectionOptions) : {}
				});
			}
			const res = await resolve(event, { transformPageChunk: addBugTrackCodeToPage({
				injectFetchProxyScript: options.injectFetchProxyScript ?? true,
				isVercelIsrRender: event.request.headers.has("x-vercel-isr"),
				requestStart
			}) });
			const requestSpan = bugtrackSpan ?? kitRootSpan;
			if (requestSpan) setHttpStatus(requestSpan, res.status);
			return res;
		};
		return kitTracingEnabled ? await resolveWithBugTrack() : await startSpan({
			attributes: {
				[BUGTRACK_OP]: HTTP_SERVER,
				[BUGTRACK_ORIGIN]: "auto.http.sveltekit",
				[BUGTRACK_SEGMENT_NAME_SOURCE]: routeId ? "route" : "url",
				[HTTP_REQUEST_METHOD]: event.request.method,
				[URL_FULL]: filterCollectedUrl(event.url.href),
				[URL_PATH]: event.url.pathname,
				...routeId && { [HTTP_ROUTE]: routeId },
				...dataCollectionOptions ? httpHeadersToSpanAttributes(winterCGHeadersToDict(event.request.headers), dataCollectionOptions) : {}
			},
			name: routeId || !client || !hasSpanStreamingEnabled(client) ? routeName : event.request.method?.toUpperCase() || HTTP_SPAN_NAME_FALLBACK
		}, resolveWithBugTrack);
	} catch (e) {
		sendErrorToBugTrack(e, "handle");
		throw e;
	} finally {
		await flushIfServerless();
	}
}
/**
* A SvelteKit handle function that wraps the request for BugTrack error and
* performance monitoring.
*
* Usage:
* ```
* // src/hooks.server.ts
* import { bugtrackHandle } from '@bugtrack/sveltekit';
*
* export const handle = bugtrackHandle();
*
* // Optionally use the `sequence` function to add additional handlers.
* // export const handle = sequence(bugtrackHandle(), yourCustomHandler);
* ```
*/
function bugtrackHandle(handlerOptions) {
	setTunnelDefaults({ basePath: getTunnelBasePath() });
	const { handleUnknownRoutes, ...rest } = handlerOptions ?? {};
	const options = {
		handleUnknownRoutes: handleUnknownRoutes ?? false,
		...rest
	};
	const bugtrackRequestHandler = (input) => {
		const tunnelResponse = handleServedTunnelRequest(input.event.request);
		if (tunnelResponse) return tunnelResponse;
		const backwardsForwardsCompatibleEvent = input.event;
		if ("_bugtrackSkipRequestIsolation" in backwardsForwardsCompatibleEvent.locals && backwardsForwardsCompatibleEvent.locals._bugtrackSkipRequestIsolation || input.event.isSubRequest) return instrumentHandle(input, { ...options });
		return withIsolationScope((isolationScope) => {
			isolationScope.setSDKProcessingMetadata({ normalizedRequest: winterCGRequestToRequestData(input.event.request) });
			if (backwardsForwardsCompatibleEvent.tracing?.enabled) return instrumentHandle(input, options);
			return continueTrace(getTracePropagationData(input.event), () => instrumentHandle(input, options));
		});
	};
	return bugtrackRequestHandler;
}
export { FETCH_PROXY_SCRIPT, addBugTrackCodeToPage, bugtrackHandle, isFetchProxyRequired };

//# sourceMappingURL=handle.js.map