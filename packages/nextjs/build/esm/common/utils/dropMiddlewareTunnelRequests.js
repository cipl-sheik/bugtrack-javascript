import { BUGTRACK_ORIGIN, HTTP_TARGET, URL_FULL, URL_PATH } from "@bugtrack/conventions/attributes";
import { escapeStringForRegex, getClient, isBugTrackRequestUrl, normalizeTunnelBasePath } from "@bugtrack/core";
import { getServedTunnel } from "@bugtrack/core/server";
import { ATTR_NEXT_ROUTE, ATTR_NEXT_SPAN_TYPE } from "../nextSpanAttributes.js";
import { TUNNEL_ROUTE_HANDLER_PATH, getTunnelRouteRequestPattern, isPathnameUnderBugTrackTunnelRoute } from "./tunnelPathnameMatch.js";
import { TRANSACTION_ATTR_SHOULD_DROP_TRANSACTION } from "../span-attributes-with-logic-attached.js";
// src/common/utils/dropMiddlewareTunnelRequests.ts
/**
* The paths of the managed tunnel the client serves, with the `basePath`: the ones derived from the DSNs, or the fixed
* one.
*/
function getServedTunnelPaths(client) {
	const servedTunnel = getServedTunnel(client);
	if (!servedTunnel) return [];
	const basePath = normalizeTunnelBasePath(servedTunnel.basePath);
	return servedTunnel.paths.map((path) => `${basePath}${path}`);
}
/**
* Drops spans for tunnel requests from middleware, fetch instrumentation, or BaseServer.handleRequest.
* This catches:
* 1. Requests to the local tunnel route (before rewrite) via middleware or BaseServer.handleRequest
* 2. Requests to BugTrack ingest (after rewrite) via fetch spans
*/
function dropMiddlewareTunnelRequests(span, attrs, client = getClient()) {
	if ((client?.getOptions())?.enableOpenTelemetrySetup === false) return;
	const isMiddleware = attrs?.["next.span_type"] === "Middleware.execute" || attrs?.["next.span_type"] === "Next.request";
	const isFetchSpan = attrs?.[BUGTRACK_ORIGIN] === "auto.http.node_fetch";
	const isBaseServerHandleRequest = attrs?.[ATTR_NEXT_SPAN_TYPE] === "BaseServer.handleRequest";
	if (!isMiddleware && !isFetchSpan && !isBaseServerHandleRequest) return;
	const isTunnel = isTunnelRouteSpan(attrs || {}, client);
	const isBugTrack = isBugTrackRequestSpan(attrs || {}, client);
	if (isTunnel || isBugTrack) span.setAttribute(TRANSACTION_ATTR_SHOULD_DROP_TRANSACTION, true);
}
function isBugTrackRequestSpan(attrs, client) {
	const httpUrl = attrs[URL_FULL];
	if (!httpUrl) return false;
	return isBugTrackRequestUrl(httpUrl.toString(), client);
}
/**
* Checks if a span's HTTP target matches the tunnel route.
*/
function isTunnelRouteSpan(spanAttributes, client = getClient()) {
	const tunnelPaths = getServedTunnelPaths(client);
	if (!tunnelPaths.length) return false;
	const target = spanAttributes[URL_PATH] ?? spanAttributes[HTTP_TARGET];
	if (typeof target === "string") {
		const pathname = target.split("?")[0] || "";
		return tunnelPaths.some((tunnelPath) => isPathnameUnderBugTrackTunnelRoute(pathname, tunnelPath));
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
		[ATTR_NEXT_SPAN_TYPE]: /^(?:BaseServer\.handleRequest|Middleware\.execute|Next\.request)$/,
		[HTTP_TARGET]: getTunnelRouteRequestPattern(tunnelPaths)
	} }, { attributes: {
		[ATTR_NEXT_SPAN_TYPE]: /^AppRouteRouteHandlers\.runHandler$/,
		[ATTR_NEXT_ROUTE]: new RegExp(`^${escapeStringForRegex(TUNNEL_ROUTE_HANDLER_PATH)}(?:/route)?$`)
	} }];
}
export { dropMiddlewareTunnelRequests, getTunnelRouteIgnoreSpans, isTunnelRouteSpan };

//# sourceMappingURL=dropMiddlewareTunnelRequests.js.map