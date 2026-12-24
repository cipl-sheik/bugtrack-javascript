import { BUGTRACK_OP, BUGTRACK_ORIGIN, BUGTRACK_SEGMENT_NAME_SOURCE, HTTP_METHOD, HTTP_REQUEST_METHOD, HTTP_ROUTE, HTTP_TARGET, URL_PATH, URL_TEMPLATE } from "@bugtrack/conventions/attributes";
import { HTTP_SERVER, MIDDLEWARE } from "@bugtrack/conventions/op";
import { stripUrlQueryAndFragment } from "@bugtrack/core";
import { MIDDLEWARE_SPAN_NAME_REGEX, getMiddlewareSegmentForPath } from "../common/utils/middlewareSegmentName.js";
import { ATTR_NEXT_ROUTE, ATTR_NEXT_SPAN_NAME } from "../common/nextSpanAttributes.js";
import { TRANSACTION_ATTR_BUGTRACK_ROUTE_BACKFILL } from "../common/span-attributes-with-logic-attached.js";
import { backfillHttpResponseStatusCode } from "../common/utils/backfillHttpResponseStatusCode.js";
// src/server/enhanceHandleRequestRootSpan.ts
/**
* Normalizes name, op and source for the root span of a Next.js `BaseServer.handleRequest` request.
*
* Called from two places that operate on different shapes of the same underlying root span:
* - Legacy mode: from `preprocessEvent`, adapted around a transaction `Event` whose `contexts.trace.data`
*   holds the root span's attributes and whose `event.transaction` is the root span's name.
* - Streamed mode: from `processSegmentSpan`, adapted around a `StreamedSpanJSON` (the streamed
*   counterpart of the legacy transaction root) directly.
*
* The `MutableRootSpan` adapter hides those differences so the enhancement logic can be shared.
*/
function enhanceHandleRequestRootSpan(span) {
	const { attributes } = span;
	if (attributes["next.span_type"] !== "BaseServer.handleRequest" && attributes[BUGTRACK_ORIGIN] !== "auto.http.cloudflare") return;
	attributes[BUGTRACK_OP] = HTTP_SERVER;
	span.setOp(HTTP_SERVER);
	backfillHttpResponseStatusCode(attributes);
	const currentName = span.getName();
	if (currentName) span.setName(stripUrlQueryAndFragment(currentName));
	const method = attributes[HTTP_REQUEST_METHOD] ?? attributes[HTTP_METHOD];
	const target = attributes[URL_PATH] ?? attributes[HTTP_TARGET];
	const route = attributes[HTTP_ROUTE] || attributes["next.route"];
	const spanName = attributes[ATTR_NEXT_SPAN_NAME];
	if (typeof method === "string" && typeof route === "string" && !route.startsWith("middleware")) {
		const cleanRoute = route.replace(/\/route$/, "");
		span.setName(`${method} ${cleanRoute}`);
		attributes[BUGTRACK_SEGMENT_NAME_SOURCE] = "route";
		attributes[HTTP_ROUTE] = cleanRoute;
		attributes[ATTR_NEXT_ROUTE] = cleanRoute;
	}
	const routeBackfill = attributes[TRANSACTION_ATTR_BUGTRACK_ROUTE_BACKFILL];
	if (typeof routeBackfill === "string" && span.getName() !== "GET /_app") {
		span.setName(`${typeof method === "string" ? method : "GET"} ${routeBackfill}`);
		attributes[BUGTRACK_SEGMENT_NAME_SOURCE] = "route";
		attributes[HTTP_ROUTE] = attributes[HTTP_ROUTE] ?? routeBackfill;
	}
	const middlewareMethod = typeof spanName === "string" ? spanName.match(MIDDLEWARE_SPAN_NAME_REGEX)?.[1] : void 0;
	if (middlewareMethod) {
		const segment = getMiddlewareSegmentForPath(middlewareMethod, typeof target === "string" ? target : void 0);
		span.setName(segment.name);
		span.setOp(MIDDLEWARE);
		attributes[BUGTRACK_SEGMENT_NAME_SOURCE] = "route";
		if (segment.route) attributes[URL_TEMPLATE] = segment.route;
	}
	if (span.getName() === "GET /_error" && typeof target === "string") span.setName(`${typeof method === "string" ? `${method} ` : ""}${target}`);
}
export { enhanceHandleRequestRootSpan };

//# sourceMappingURL=enhanceHandleRequestRootSpan.js.map