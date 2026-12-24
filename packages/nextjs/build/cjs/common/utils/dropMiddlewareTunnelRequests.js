let _bugtrack_conventions_attributes = require("@bugtrack/conventions/attributes");
let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_core_server = require("@bugtrack/core/server");
const require_nextSpanAttributes = require("../nextSpanAttributes.js");
const require_tunnelPathnameMatch = require("./tunnelPathnameMatch.js");
const require_span_attributes_with_logic_attached = require("../span-attributes-with-logic-attached.js");
// src/common/utils/dropMiddlewareTunnelRequests.ts
/**
* The paths of the managed tunnel the client serves, with the `basePath`: the ones derived from the DSNs, or the fixed
* one.
*/
function getServedTunnelPaths(client) {
	const servedTunnel = (0, _bugtrack_core_server.getServedTunnel)(client);
	if (!servedTunnel) return [];
	const basePath = (0, _bugtrack_core.normalizeTunnelBasePath)(servedTunnel.basePath);
	return servedTunnel.paths.map((path) => `${basePath}${path}`);
}
/**
* Drops spans for tunnel requests from middleware, fetch instrumentation, or BaseServer.handleRequest.
* This catches:
* 1. Requests to the local tunnel route (before rewrite) via middleware or BaseServer.handleRequest
* 2. Requests to BugTrack ingest (after rewrite) via fetch spans
*/
function dropMiddlewareTunnelRequests(span, attrs, client = (0, _bugtrack_core.getClient)()) {
	if ((client?.getOptions())?.enableOpenTelemetrySetup === false) return;
	const isMiddleware = attrs?.["next.span_type"] === "Middleware.execute" || attrs?.["next.span_type"] === "Next.request";
	const isFetchSpan = attrs?.[_bugtrack_conventions_attributes.BUGTRACK_ORIGIN] === "auto.http.node_fetch";
	const isBaseServerHandleRequest = attrs?.[require_nextSpanAttributes.ATTR_NEXT_SPAN_TYPE] === "BaseServer.handleRequest";
	if (!isMiddleware && !isFetchSpan && !isBaseServerHandleRequest) return;
	const isTunnel = isTunnelRouteSpan(attrs || {}, client);
	const isBugTrack = isBugTrackRequestSpan(attrs || {}, client);
	if (isTunnel || isBugTrack) span.setAttribute(require_span_attributes_with_logic_attached.TRANSACTION_ATTR_SHOULD_DROP_TRANSACTION, true);
}
function isBugTrackRequestSpan(attrs, client) {
	const httpUrl = attrs[_bugtrack_conventions_attributes.URL_FULL];
	if (!httpUrl) return false;
	return (0, _bugtrack_core.isBugTrackRequestUrl)(httpUrl.toString(), client);
}
/**
* Checks if a span's HTTP target matches the tunnel route.
*/
function isTunnelRouteSpan(spanAttributes, client = (0, _bugtrack_core.getClient)()) {
	const tunnelPaths = getServedTunnelPaths(client);
	if (!tunnelPaths.length) return false;
	const target = spanAttributes[_bugtrack_conventions_attributes.URL_PATH] ?? spanAttributes[_bugtrack_conventions_attributes.HTTP_TARGET];
	if (typeof target === "string") {
		const pathname = target.split("?")[0] || "";
		return tunnelPaths.some((tunnelPath) => require_tunnelPathnameMatch.isPathnameUnderBugTrackTunnelRoute(pathname, tunnelPath));
	}
	return false;
}
/**
* Returns `ignoreSpans` entries for the spans of incoming requests to the tunnel the client serves. Call it after
* `init`, which sets up the served tunnel.
*
* Span streaming checks `ignoreSpans` at span start, before `dropMiddlewareTunnelRequests` runs. Next.js sets only
* `http.target` then, which the `url.path` filters of the managed tunnel don't read. The entries match only Next.js
* request spans, so other spans with the same path are kept.
*/
function getTunnelRouteIgnoreSpans(client) {
	const tunnelPaths = getServedTunnelPaths(client);
	if (!tunnelPaths.length) return [];
	return [{ attributes: {
		[require_nextSpanAttributes.ATTR_NEXT_SPAN_TYPE]: /^(?:BaseServer\.handleRequest|Middleware\.execute|Next\.request)$/,
		[_bugtrack_conventions_attributes.HTTP_TARGET]: require_tunnelPathnameMatch.getTunnelRouteRequestPattern(tunnelPaths)
	} }, { attributes: {
		[require_nextSpanAttributes.ATTR_NEXT_SPAN_TYPE]: /^AppRouteRouteHandlers\.runHandler$/,
		[require_nextSpanAttributes.ATTR_NEXT_ROUTE]: new RegExp(`^${(0, _bugtrack_core.escapeStringForRegex)(require_tunnelPathnameMatch.TUNNEL_ROUTE_HANDLER_PATH)}(?:/route)?$`)
	} }];
}
exports.dropMiddlewareTunnelRequests = dropMiddlewareTunnelRequests;
exports.getTunnelRouteIgnoreSpans = getTunnelRouteIgnoreSpans;
exports.isTunnelRouteSpan = isTunnelRouteSpan;

//# sourceMappingURL=dropMiddlewareTunnelRequests.js.map