import { BUGTRACK_OP, BUGTRACK_ORIGIN, BUGTRACK_SEGMENT_NAME_SOURCE, FAAS_COLDSTART, HTTP_METHOD, HTTP_REQUEST_METHOD, HTTP_ROUTE, URL_TEMPLATE } from "@bugtrack/conventions/attributes";
import { MIDDLEWARE } from "@bugtrack/conventions/op";
import { HTTP_SPAN_NAME_FALLBACK, getIsolationScope, getRootSpan, hasSpanStreamingEnabled, spanToJSON } from "@bugtrack/core";
import { enhanceMiddlewareRootSpan } from "../common/enhanceMiddlewareRootSpan.js";
import { getMiddlewareSegment } from "../common/utils/middlewareSegmentName.js";
import { ATTR_NEXT_ROUTE, ATTR_NEXT_SPAN_NAME } from "../common/nextSpanAttributes.js";
import { TRANSACTION_ATTR_SHOULD_DROP_TRANSACTION } from "../common/span-attributes-with-logic-attached.js";
import { addHeadersAsAttributes } from "../common/utils/addHeadersAsAttributes.js";
import { backfillHttpServerStatus } from "../common/utils/backfillHttpServerStatus.js";
import { dropMiddlewareTunnelRequests } from "../common/utils/dropMiddlewareTunnelRequests.js";
import { createLiveRootSpanAdapter } from "../common/utils/liveRootSpanAdapter.js";
import { maybeForkIsolationScopeForRootSpan } from "../common/utils/forkIsolationScopeForRootSpan.js";
import { setUrlProcessingMetadata } from "../common/utils/setUrlProcessingMetadata.js";
import { maybeEnhanceServerComponentSpanName } from "../common/utils/tracingUtils.js";
import { enhanceHandleRequestRootSpan } from "./enhanceHandleRequestRootSpan.js";
import { maybeCleanupQueueSpan, maybeEnrichQueueConsumerSpan, maybeEnrichQueueProducerSpan } from "./vercelQueuesMonitoring.js";
// src/server/serverSpanHooks.ts
const NEXTJS_ERROR_PAGE_ROUTES = ["/500", "/_error"];
const INSTRUMENTATION_SPAN_TYPES = ["Instrumentation.loadModule", "Instrumentation.register"];
const NEXTJS_SERVER_IGNORE_SPANS = [
	/^GET (\/.*)?\/_next\/static\//,
	/\/__nextjs_original-stack-frame/,
	/^\/404$/,
	/^(GET|HEAD|POST|PUT|DELETE|CONNECT|OPTIONS|TRACE|PATCH) \/(404|_not-found)$/,
	/^NextServer\.getRequestHandler$/,
	{ attributes: { [TRANSACTION_ATTR_SHOULD_DROP_TRANSACTION]: true } }
];
/**
* Registers the hooks that name, enrich and filter the spans and events of the Next.js server on `client`.
*/
function addNextjsServerSpanHooks(client) {
	client.on("beforeSampling", (samplingData) => {
		if (INSTRUMENTATION_SPAN_TYPES.includes(samplingData.spanAttributes["next.span_type"])) samplingData.parentSampled = false;
	});
	client.on("spanStart", (span) => handleOnSpanStart(span, client));
	client.on("spanEnd", (span) => {
		if (span !== getRootSpan(span)) return;
		const mutableRootSpan = createLiveRootSpanAdapter(span);
		enhanceHandleRequestRootSpan(mutableRootSpan);
		enhanceMiddlewareRootSpan(mutableRootSpan);
		backfillHttpServerStatus(span);
	});
	client.on("spanEnd", maybeCleanupQueueSpan);
	client.on("preprocessEvent", (event) => {
		setUrlProcessingMetadata(event);
	});
}
/**
* Hoists the parameterized route that a Next.js span carries in `next.route` up to the root span, as its name and
* `http.route`.
*/
function maybeHoistRouteToRootSpan(spanAttributes, rootSpan, rootSpanAttributes) {
	if (typeof spanAttributes?.["next.route"] !== "string") return;
	const route = spanAttributes[ATTR_NEXT_ROUTE].replace(/\/route$/, "");
	const isErrorPageBehindMiddleware = NEXTJS_ERROR_PAGE_ROUTES.includes(route) && rootSpanAttributes?.[BUGTRACK_SEGMENT_NAME_SOURCE] === "route";
	const method = rootSpanAttributes?.[HTTP_REQUEST_METHOD] || rootSpanAttributes?.[HTTP_METHOD];
	const rootSpanName = rootSpanAttributes?.[ATTR_NEXT_SPAN_NAME];
	const isNamedByMiddleware = typeof rootSpanName === "string" && rootSpanName.startsWith("middleware ");
	if (!method || rootSpanAttributes?.[HTTP_ROUTE] || isErrorPageBehindMiddleware || isNamedByMiddleware) return;
	const name = typeof method === "string" ? `${method} ${route}` : route;
	rootSpan.updateName(name);
	rootSpan.setAttributes({
		[HTTP_ROUTE]: route,
		[ATTR_NEXT_ROUTE]: route,
		[BUGTRACK_SEGMENT_NAME_SOURCE]: "route"
	});
	getIsolationScope().setTransactionName(name);
	maybeEnrichQueueConsumerSpan(rootSpan);
}
/** Names the root span after the middleware and sets the op of the middleware span. */
function handleMiddlewareSpanStart(span, spanAttributes, rootSpan, rootSpanAttributes) {
	const middlewareName = spanAttributes?.[ATTR_NEXT_SPAN_NAME];
	span.setAttribute(BUGTRACK_OP, MIDDLEWARE);
	if (rootSpanAttributes?.["next.span_type"] === void 0) {
		if (typeof middlewareName === "string" && !rootSpanAttributes?.[HTTP_ROUTE]) {
			rootSpan.updateName(getMiddlewareSegment(spanAttributes)?.name ?? middlewareName);
			rootSpan.setAttribute(BUGTRACK_SEGMENT_NAME_SOURCE, "route");
		}
	} else if (typeof middlewareName === "string") {
		const segment = getMiddlewareSegment(spanAttributes);
		rootSpan.updateName(segment?.name ?? middlewareName);
		rootSpan.setAttributes({
			[ATTR_NEXT_SPAN_NAME]: middlewareName,
			[BUGTRACK_SEGMENT_NAME_SOURCE]: "route",
			[URL_TEMPLATE]: segment?.route
		});
	}
	span.setAttribute(BUGTRACK_ORIGIN, "auto");
}
/**
* Handles the on span start event for Next.js spans.
* This function is used to enhance the span with additional information such as the route, the method, the headers, etc.
* It is called for every span that is started by Next.js.
* @param span The span that is starting.
* @param client The client the hook is registered on.
*/
function handleOnSpanStart(span, client) {
	const spanAttributes = spanToJSON(span).attributes;
	const rootSpan = getRootSpan(span);
	const rootSpanAttributes = spanToJSON(rootSpan).attributes;
	const isRootSpan = span === rootSpan;
	dropMiddlewareTunnelRequests(span, spanAttributes, client);
	if (process.env.VERCEL && !isRootSpan && INSTRUMENTATION_SPAN_TYPES.includes(spanAttributes?.["next.span_type"])) rootSpan.setAttribute(FAAS_COLDSTART, true);
	if (isRootSpan && spanAttributes?.["next.span_type"] === "BaseServer.handleRequest" && hasSpanStreamingEnabled(client)) {
		const method = spanAttributes[HTTP_REQUEST_METHOD] ?? spanAttributes[HTTP_METHOD];
		createLiveRootSpanAdapter(span).setName((typeof method === "string" ? method.toUpperCase() : "") || HTTP_SPAN_NAME_FALLBACK);
	}
	if (isRootSpan && spanAttributes?.["next.span_type"] === "Next.request") {
		const segment = getMiddlewareSegment(spanAttributes);
		if (segment) {
			createLiveRootSpanAdapter(span).setName(segment.name);
			span.setAttributes({
				[BUGTRACK_SEGMENT_NAME_SOURCE]: "route",
				[URL_TEMPLATE]: segment.route
			});
		}
	}
	maybeHoistRouteToRootSpan(spanAttributes, rootSpan, rootSpanAttributes);
	if (spanAttributes?.["next.span_type"] === "Middleware.execute") handleMiddlewareSpanStart(span, spanAttributes, rootSpan, rootSpanAttributes);
	if (spanAttributes?.["next.span_type"] !== void 0) span.setAttribute(BUGTRACK_ORIGIN, "auto");
	if (isRootSpan) {
		const headers = getIsolationScope().getScopeData().sdkProcessingMetadata?.normalizedRequest?.headers;
		addHeadersAsAttributes(headers, rootSpan);
	}
	maybeForkIsolationScopeForRootSpan(span, spanAttributes);
	maybeEnhanceServerComponentSpanName(span, spanAttributes, rootSpanAttributes, client);
	maybeEnrichQueueProducerSpan(span);
}
export { NEXTJS_SERVER_IGNORE_SPANS, addNextjsServerSpanHooks, handleOnSpanStart };

//# sourceMappingURL=serverSpanHooks.js.map