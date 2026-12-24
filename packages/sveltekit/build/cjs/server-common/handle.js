let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_core_server = require("@bugtrack/core/server");
const require_tunnel = require("../common/tunnel.js");
const require_debug_build = require("../common/debug-build.js");
const require_utils = require("./utils.js");
let _bugtrack_conventions_attributes = require("@bugtrack/conventions/attributes");
let _bugtrack_conventions_op = require("@bugtrack/conventions/op");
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
	const release = _bugtrack_core.GLOBAL_OBJ.__bugtrack_sveltekit_release;
	return release ? (0, _bugtrack_core_server._INTERNAL_getReleaseMetaTag)(release) : "";
}
/**
* Returns the meta tags for the pageload. A page rendered for this request gets the trace meta tags. A page
* that many visitors get, such as a prerendered or ISR page, gets `bugtrack-cache-origin` instead, so each
* pageload starts its own trace.
*/
function getPageMetaTags(html, isVercelIsrRender, requestStart) {
	if (!isVercelIsrRender && !isSvelteKitBuilding()) return (0, _bugtrack_core.getTraceMetaTags)();
	if (!isServerRenderedPage(html)) return "";
	return (0, _bugtrack_core_server._INTERNAL_getCacheOriginMetaTags)(isVercelIsrRender ? (0, _bugtrack_core_server._INTERNAL_getRootSpanBugTrackTrace)() : void 0, requestStart);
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
	const requestStart = (0, _bugtrack_core.timestampInSeconds)();
	const routeId = event.route?.id;
	const kitRootSpan = event.tracing?.enabled ? event.tracing.root : void 0;
	if (!routeId && !options.handleUnknownRoutes) {
		const res = await resolve(event);
		if (kitRootSpan) (0, _bugtrack_core.setHttpStatus)(kitRootSpan, res.status);
		return res;
	}
	if (options.injectFetchProxyScript == null) try {
		const { VERSION } = await import("@sveltejs/kit");
		options.injectFetchProxyScript = isFetchProxyRequired(VERSION);
	} catch {
		options.injectFetchProxyScript = true;
	}
	const routeName = `${event.request.method} ${routeId || event.url.pathname}`;
	if ((0, _bugtrack_core.getIsolationScope)() !== (0, _bugtrack_core.getDefaultIsolationScope)()) (0, _bugtrack_core.getIsolationScope)().setTransactionName(routeName);
	else require_debug_build.DEBUG_BUILD && _bugtrack_core.debug.warn("Isolation scope is default isolation scope - skipping setting transactionName");
	const kitTracingEnabled = event.tracing?.enabled;
	const client = (0, _bugtrack_core.getClient)();
	const dataCollectionOptions = client?.getDataCollectionOptions();
	try {
		const resolveWithBugTrack = async (bugtrackSpan) => {
			(0, _bugtrack_core.getCurrentScope)().setSDKProcessingMetadata({ normalizedRequest: (0, _bugtrack_core.winterCGRequestToRequestData)(event.request) });
			if (kitRootSpan) {
				const spanJson = (0, _bugtrack_core.spanToJSON)(kitRootSpan);
				const kitRootSpanAttributes = spanJson.attributes;
				const originalName = spanJson.name;
				const kitRoute = kitRootSpanAttributes[_bugtrack_conventions_attributes.HTTP_ROUTE];
				const routeName = typeof kitRoute === "string" ? kitRoute : routeId;
				if (routeName && typeof routeName === "string") (0, _bugtrack_core.updateSpanName)(kitRootSpan, `${event.request.method ?? "GET"} ${routeName}`);
				else if (client && (0, _bugtrack_core.hasSpanStreamingEnabled)(client)) (0, _bugtrack_core.updateSpanName)(kitRootSpan, event.request.method?.toUpperCase() || _bugtrack_core.HTTP_SPAN_NAME_FALLBACK);
				kitRootSpan.setAttributes({
					[_bugtrack_conventions_attributes.BUGTRACK_OP]: _bugtrack_conventions_op.HTTP_SERVER,
					[_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: "auto.http.sveltekit",
					[_bugtrack_conventions_attributes.BUGTRACK_SEGMENT_NAME_SOURCE]: routeName ? "route" : "url",
					[_bugtrack_conventions_attributes.SVELTEKIT_TRACING_ORIGINAL_NAME]: originalName,
					[_bugtrack_conventions_attributes.URL_FULL]: kitRootSpanAttributes[_bugtrack_conventions_attributes.URL_FULL] ?? (0, _bugtrack_core.filterCollectedUrl)(event.url.href),
					[_bugtrack_conventions_attributes.URL_PATH]: kitRootSpanAttributes[_bugtrack_conventions_attributes.URL_PATH] ?? event.url.pathname,
					...routeName && { [_bugtrack_conventions_attributes.HTTP_ROUTE]: routeName },
					...dataCollectionOptions ? (0, _bugtrack_core.httpHeadersToSpanAttributes)((0, _bugtrack_core.winterCGHeadersToDict)(event.request.headers), dataCollectionOptions) : {}
				});
			}
			const res = await resolve(event, { transformPageChunk: addBugTrackCodeToPage({
				injectFetchProxyScript: options.injectFetchProxyScript ?? true,
				isVercelIsrRender: event.request.headers.has("x-vercel-isr"),
				requestStart
			}) });
			const requestSpan = bugtrackSpan ?? kitRootSpan;
			if (requestSpan) (0, _bugtrack_core.setHttpStatus)(requestSpan, res.status);
			return res;
		};
		return kitTracingEnabled ? await resolveWithBugTrack() : await (0, _bugtrack_core.startSpan)({
			attributes: {
				[_bugtrack_conventions_attributes.BUGTRACK_OP]: _bugtrack_conventions_op.HTTP_SERVER,
				[_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: "auto.http.sveltekit",
				[_bugtrack_conventions_attributes.BUGTRACK_SEGMENT_NAME_SOURCE]: routeId ? "route" : "url",
				[_bugtrack_conventions_attributes.HTTP_REQUEST_METHOD]: event.request.method,
				[_bugtrack_conventions_attributes.URL_FULL]: (0, _bugtrack_core.filterCollectedUrl)(event.url.href),
				[_bugtrack_conventions_attributes.URL_PATH]: event.url.pathname,
				...routeId && { [_bugtrack_conventions_attributes.HTTP_ROUTE]: routeId },
				...dataCollectionOptions ? (0, _bugtrack_core.httpHeadersToSpanAttributes)((0, _bugtrack_core.winterCGHeadersToDict)(event.request.headers), dataCollectionOptions) : {}
			},
			name: routeId || !client || !(0, _bugtrack_core.hasSpanStreamingEnabled)(client) ? routeName : event.request.method?.toUpperCase() || _bugtrack_core.HTTP_SPAN_NAME_FALLBACK
		}, resolveWithBugTrack);
	} catch (e) {
		require_utils.sendErrorToBugTrack(e, "handle");
		throw e;
	} finally {
		await (0, _bugtrack_core_server.flushIfServerless)();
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
	(0, _bugtrack_core_server.setTunnelDefaults)({ basePath: require_tunnel.getTunnelBasePath() });
	const { handleUnknownRoutes, ...rest } = handlerOptions ?? {};
	const options = {
		handleUnknownRoutes: handleUnknownRoutes ?? false,
		...rest
	};
	const bugtrackRequestHandler = (input) => {
		const tunnelResponse = (0, _bugtrack_core_server.handleServedTunnelRequest)(input.event.request);
		if (tunnelResponse) return tunnelResponse;
		const backwardsForwardsCompatibleEvent = input.event;
		if ("_bugtrackSkipRequestIsolation" in backwardsForwardsCompatibleEvent.locals && backwardsForwardsCompatibleEvent.locals._bugtrackSkipRequestIsolation || input.event.isSubRequest) return instrumentHandle(input, { ...options });
		return (0, _bugtrack_core.withIsolationScope)((isolationScope) => {
			isolationScope.setSDKProcessingMetadata({ normalizedRequest: (0, _bugtrack_core.winterCGRequestToRequestData)(input.event.request) });
			if (backwardsForwardsCompatibleEvent.tracing?.enabled) return instrumentHandle(input, options);
			return (0, _bugtrack_core.continueTrace)(require_utils.getTracePropagationData(input.event), () => instrumentHandle(input, options));
		});
	};
	return bugtrackRequestHandler;
}
exports.FETCH_PROXY_SCRIPT = FETCH_PROXY_SCRIPT;
exports.addBugTrackCodeToPage = addBugTrackCodeToPage;
exports.bugtrackHandle = bugtrackHandle;
exports.isFetchProxyRequired = isFetchProxyRequired;

//# sourceMappingURL=handle.js.map