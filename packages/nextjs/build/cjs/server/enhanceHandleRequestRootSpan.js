let _bugtrack_conventions_attributes = require("@bugtrack/conventions/attributes");
let _bugtrack_conventions_op = require("@bugtrack/conventions/op");
let _bugtrack_core = require("@bugtrack/core");
const require_middlewareSegmentName = require("../common/utils/middlewareSegmentName.js");
const require_nextSpanAttributes = require("../common/nextSpanAttributes.js");
const require_span_attributes_with_logic_attached = require("../common/span-attributes-with-logic-attached.js");
const require_backfillHttpResponseStatusCode = require("../common/utils/backfillHttpResponseStatusCode.js");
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
	if (attributes["next.span_type"] !== "BaseServer.handleRequest" && attributes[_bugtrack_conventions_attributes.BUGTRACK_ORIGIN] !== "auto.http.cloudflare") return;
	attributes[_bugtrack_conventions_attributes.BUGTRACK_OP] = _bugtrack_conventions_op.HTTP_SERVER;
	span.setOp(_bugtrack_conventions_op.HTTP_SERVER);
	require_backfillHttpResponseStatusCode.backfillHttpResponseStatusCode(attributes);
	const currentName = span.getName();
	if (currentName) span.setName((0, _bugtrack_core.stripUrlQueryAndFragment)(currentName));
	const method = attributes[_bugtrack_conventions_attributes.HTTP_REQUEST_METHOD] ?? attributes[_bugtrack_conventions_attributes.HTTP_METHOD];
	const target = attributes[_bugtrack_conventions_attributes.URL_PATH] ?? attributes[_bugtrack_conventions_attributes.HTTP_TARGET];
	const route = attributes[_bugtrack_conventions_attributes.HTTP_ROUTE] || attributes["next.route"];
	const spanName = attributes[require_nextSpanAttributes.ATTR_NEXT_SPAN_NAME];
	if (typeof method === "string" && typeof route === "string" && !route.startsWith("middleware")) {
		const cleanRoute = route.replace(/\/route$/, "");
		span.setName(`${method} ${cleanRoute}`);
		attributes[_bugtrack_conventions_attributes.BUGTRACK_SEGMENT_NAME_SOURCE] = "route";
		attributes[_bugtrack_conventions_attributes.HTTP_ROUTE] = cleanRoute;
		attributes[require_nextSpanAttributes.ATTR_NEXT_ROUTE] = cleanRoute;
	}
	const routeBackfill = attributes[require_span_attributes_with_logic_attached.TRANSACTION_ATTR_BUGTRACK_ROUTE_BACKFILL];
	if (typeof routeBackfill === "string" && span.getName() !== "GET /_app") {
		span.setName(`${typeof method === "string" ? method : "GET"} ${routeBackfill}`);
		attributes[_bugtrack_conventions_attributes.BUGTRACK_SEGMENT_NAME_SOURCE] = "route";
		attributes[_bugtrack_conventions_attributes.HTTP_ROUTE] = attributes[_bugtrack_conventions_attributes.HTTP_ROUTE] ?? routeBackfill;
	}
	const middlewareMethod = typeof spanName === "string" ? spanName.match(require_middlewareSegmentName.MIDDLEWARE_SPAN_NAME_REGEX)?.[1] : void 0;
	if (middlewareMethod) {
		const segment = require_middlewareSegmentName.getMiddlewareSegmentForPath(middlewareMethod, typeof target === "string" ? target : void 0);
		span.setName(segment.name);
		span.setOp(_bugtrack_conventions_op.MIDDLEWARE);
		attributes[_bugtrack_conventions_attributes.BUGTRACK_SEGMENT_NAME_SOURCE] = "route";
		if (segment.route) attributes[_bugtrack_conventions_attributes.URL_TEMPLATE] = segment.route;
	}
	if (span.getName() === "GET /_error" && typeof target === "string") span.setName(`${typeof method === "string" ? `${method} ` : ""}${target}`);
}
exports.enhanceHandleRequestRootSpan = enhanceHandleRequestRootSpan;

//# sourceMappingURL=enhanceHandleRequestRootSpan.js.map