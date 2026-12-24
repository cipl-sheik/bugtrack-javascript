let _bugtrack_conventions_op = require("@bugtrack/conventions/op");
let _bugtrack_conventions_attributes = require("@bugtrack/conventions/attributes");
let _bugtrack_core = require("@bugtrack/core");
const require_nextSpanAttributes = require("./nextSpanAttributes.js");
const require_middlewareSegmentName = require("./utils/middlewareSegmentName.js");
// src/common/enhanceMiddlewareRootSpan.ts
/**
* Normalizes the transaction name and op for the root span of a Next.js proxy (middleware) run.
*
* The root span is `Middleware.execute`, or the `Next.request` span that Next.js 16.4.3+ inserts around it when it runs
* the proxy separately from the render without an incoming trace (e.g. on Vercel).
*
* On the Edge runtime, middleware always runs in a detached sandbox, so `Middleware.execute` is the root span.
* On the Node.js runtime, this is the case since vercel/next.js#95306, where in-process
* middleware runs in a detached OTel context instead of inside the `BaseServer.handleRequest` span.
*
* Older Next.js versions append the full URL to the middleware span name (e.g. `middleware GET /foo?bar=1`),
* producing high-cardinality transaction names. We collapse the name to `middleware {METHOD}` (plus the route, see
* `getMiddlewareSegment`) when possible, and strip query/fragment otherwise.
*/
function enhanceMiddlewareRootSpan(span) {
	const { attributes } = span;
	const spanType = attributes[require_nextSpanAttributes.ATTR_NEXT_SPAN_TYPE];
	if (spanType !== "Middleware.execute" && spanType !== "Next.request") return;
	span.setOp(_bugtrack_conventions_op.MIDDLEWARE);
	const spanName = attributes[require_nextSpanAttributes.ATTR_NEXT_SPAN_NAME];
	if (typeof spanName !== "string" || !spanName || !span.getName()) return;
	const segment = require_middlewareSegmentName.getMiddlewareSegment(attributes);
	if (segment) {
		span.setName(segment.name);
		attributes[_bugtrack_conventions_attributes.BUGTRACK_SEGMENT_NAME_SOURCE] = "route";
		if (segment.route) attributes[_bugtrack_conventions_attributes.URL_TEMPLATE] = segment.route;
	} else if (spanType === "Middleware.execute") span.setName((0, _bugtrack_core.stripUrlQueryAndFragment)(spanName));
}
exports.enhanceMiddlewareRootSpan = enhanceMiddlewareRootSpan;

//# sourceMappingURL=enhanceMiddlewareRootSpan.js.map