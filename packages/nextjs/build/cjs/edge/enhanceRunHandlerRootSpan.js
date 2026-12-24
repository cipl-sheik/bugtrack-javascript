let _bugtrack_conventions_attributes = require("@bugtrack/conventions/attributes");
let _bugtrack_conventions_op = require("@bugtrack/conventions/op");
const require_nextSpanAttributes = require("../common/nextSpanAttributes.js");
const require_span_attributes_with_logic_attached = require("../common/span-attributes-with-logic-attached.js");
// src/edge/enhanceRunHandlerRootSpan.ts
/**
* Normalizes name, op and source for the root span of a pages-router API route on the Edge runtime.
*
* We no longer create this transaction ourselves in `wrapApiHandlerWithBugTrack`, so the root span is the
* Next.js `Node.runHandler` span. Next.js names it `executing api route (pages) /some/route`, which we
* turn into a proper `${METHOD} ${route}` transaction with the `http.server` op and `route` source.
*
* Applied from both `preprocessEvent` (legacy transaction events) and `processSegmentSpan` (streamed spans),
* mirroring how `enhanceMiddlewareRootSpan` is wired.
*/
function enhanceRunHandlerRootSpan(span) {
	const { attributes } = span;
	if (attributes["next.span_type"] !== "Node.runHandler") return;
	const spanName = attributes[require_nextSpanAttributes.ATTR_NEXT_SPAN_NAME];
	if (typeof spanName !== "string" || !spanName.startsWith("executing api route (pages)")) return;
	span.setOp(_bugtrack_conventions_op.HTTP_SERVER);
	attributes[_bugtrack_conventions_attributes.BUGTRACK_SEGMENT_NAME_SOURCE] = "route";
	const path = spanName.replace(require_span_attributes_with_logic_attached.ATTR_NEXT_PAGES_API_ROUTE_TYPE, "").trim();
	const method = attributes[_bugtrack_conventions_attributes.HTTP_REQUEST_METHOD] ?? attributes[_bugtrack_conventions_attributes.HTTP_METHOD];
	span.setName(`${typeof method === "string" ? method : "GET"} ${path}`);
}
exports.enhanceRunHandlerRootSpan = enhanceRunHandlerRootSpan;

//# sourceMappingURL=enhanceRunHandlerRootSpan.js.map