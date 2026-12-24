let _bugtrack_conventions_attributes = require("@bugtrack/conventions/attributes");
let _bugtrack_conventions_op = require("@bugtrack/conventions/op");
let _bugtrack_core = require("@bugtrack/core");
const require_enhanceMiddlewareRootSpan = require("../common/enhanceMiddlewareRootSpan.js");
const require_middlewareSegmentName = require("../common/utils/middlewareSegmentName.js");
const require_nextSpanAttributes = require("../common/nextSpanAttributes.js");
const require_span_attributes_with_logic_attached = require("../common/span-attributes-with-logic-attached.js");
const require_addHeadersAsAttributes = require("../common/utils/addHeadersAsAttributes.js");
const require_backfillHttpServerStatus = require("../common/utils/backfillHttpServerStatus.js");
const require_dropMiddlewareTunnelRequests = require("../common/utils/dropMiddlewareTunnelRequests.js");
const require_liveRootSpanAdapter = require("../common/utils/liveRootSpanAdapter.js");
const require_forkIsolationScopeForRootSpan = require("../common/utils/forkIsolationScopeForRootSpan.js");
const require_setUrlProcessingMetadata = require("../common/utils/setUrlProcessingMetadata.js");
const require_tracingUtils = require("../common/utils/tracingUtils.js");
const require_enhanceHandleRequestRootSpan = require("./enhanceHandleRequestRootSpan.js");
const require_vercelQueuesMonitoring = require("./vercelQueuesMonitoring.js");
// src/server/serverSpanHooks.ts
const NEXTJS_ERROR_PAGE_ROUTES = ["/500", "/_error"];
const INSTRUMENTATION_SPAN_TYPES = ["Instrumentation.loadModule", "Instrumentation.register"];
const NEXTJS_SERVER_IGNORE_SPANS = [
	/^GET (\/.*)?\/_next\/static\//,
	/\/__nextjs_original-stack-frame/,
	/^\/404$/,
	/^(GET|HEAD|POST|PUT|DELETE|CONNECT|OPTIONS|TRACE|PATCH) \/(404|_not-found)$/,
	/^NextServer\.getRequestHandler$/,
	{ attributes: { [require_span_attributes_with_logic_attached.TRANSACTION_ATTR_SHOULD_DROP_TRANSACTION]: true } }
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
		if (span !== (0, _bugtrack_core.getRootSpan)(span)) return;
		const mutableRootSpan = require_liveRootSpanAdapter.createLiveRootSpanAdapter(span);
		require_enhanceHandleRequestRootSpan.enhanceHandleRequestRootSpan(mutableRootSpan);
		require_enhanceMiddlewareRootSpan.enhanceMiddlewareRootSpan(mutableRootSpan);
		require_backfillHttpServerStatus.backfillHttpServerStatus(span);
	});
	client.on("spanEnd", require_vercelQueuesMonitoring.maybeCleanupQueueSpan);
	client.on("preprocessEvent", (event) => {
		require_setUrlProcessingMetadata.setUrlProcessingMetadata(event);
	});
}
/**
* Hoists the parameterized route that a Next.js span carries in `next.route` up to the root span, as its name and
* `http.route`.
*/
function maybeHoistRouteToRootSpan(spanAttributes, rootSpan, rootSpanAttributes) {
	if (typeof spanAttributes?.["next.route"] !== "string") return;
	const route = spanAttributes[require_nextSpanAttributes.ATTR_NEXT_ROUTE].replace(/\/route$/, "");
	const isErrorPageBehindMiddleware = NEXTJS_ERROR_PAGE_ROUTES.includes(route) && rootSpanAttributes?.[_bugtrack_conventions_attributes.BUGTRACK_SEGMENT_NAME_SOURCE] === "route";
	const method = rootSpanAttributes?.[_bugtrack_conventions_attributes.HTTP_REQUEST_METHOD] || rootSpanAttributes?.[_bugtrack_conventions_attributes.HTTP_METHOD];
	const rootSpanName = rootSpanAttributes?.[require_nextSpanAttributes.ATTR_NEXT_SPAN_NAME];
	const isNamedByMiddleware = typeof rootSpanName === "string" && rootSpanName.startsWith("middleware ");
	if (!method || rootSpanAttributes?.[_bugtrack_conventions_attributes.HTTP_ROUTE] || isErrorPageBehindMiddleware || isNamedByMiddleware) return;
	const name = typeof method === "string" ? `${method} ${route}` : route;
	rootSpan.updateName(name);
	rootSpan.setAttributes({
		[_bugtrack_conventions_attributes.HTTP_ROUTE]: route,
		[require_nextSpanAttributes.ATTR_NEXT_ROUTE]: route,
		[_bugtrack_conventions_attributes.BUGTRACK_SEGMENT_NAME_SOURCE]: "route"
	});
	(0, _bugtrack_core.getIsolationScope)().setTransactionName(name);
	require_vercelQueuesMonitoring.maybeEnrichQueueConsumerSpan(rootSpan);
}
/** Names the root span after the middleware and sets the op of the middleware span. */
function handleMiddlewareSpanStart(span, spanAttributes, rootSpan, rootSpanAttributes) {
	const middlewareName = spanAttributes?.[require_nextSpanAttributes.ATTR_NEXT_SPAN_NAME];
	span.setAttribute(_bugtrack_conventions_attributes.BUGTRACK_OP, _bugtrack_conventions_op.MIDDLEWARE);
	if (rootSpanAttributes?.["next.span_type"] === void 0) {
		if (typeof middlewareName === "string" && !rootSpanAttributes?.[_bugtrack_conventions_attributes.HTTP_ROUTE]) {
			rootSpan.updateName(require_middlewareSegmentName.getMiddlewareSegment(spanAttributes)?.name ?? middlewareName);
			rootSpan.setAttribute(_bugtrack_conventions_attributes.BUGTRACK_SEGMENT_NAME_SOURCE, "route");
		}
	} else if (typeof middlewareName === "string") {
		const segment = require_middlewareSegmentName.getMiddlewareSegment(spanAttributes);
		rootSpan.updateName(segment?.name ?? middlewareName);
		rootSpan.setAttributes({
			[require_nextSpanAttributes.ATTR_NEXT_SPAN_NAME]: middlewareName,
			[_bugtrack_conventions_attributes.BUGTRACK_SEGMENT_NAME_SOURCE]: "route",
			[_bugtrack_conventions_attributes.URL_TEMPLATE]: segment?.route
		});
	}
	span.setAttribute(_bugtrack_conventions_attributes.BUGTRACK_ORIGIN, "auto");
}
/**
* Handles the on span start event for Next.js spans.
* This function is used to enhance the span with additional information such as the route, the method, the headers, etc.
* It is called for every span that is started by Next.js.
* @param span The span that is starting.
* @param client The client the hook is registered on.
*/
function handleOnSpanStart(span, client) {
	const spanAttributes = (0, _bugtrack_core.spanToJSON)(span).attributes;
	const rootSpan = (0, _bugtrack_core.getRootSpan)(span);
	const rootSpanAttributes = (0, _bugtrack_core.spanToJSON)(rootSpan).attributes;
	const isRootSpan = span === rootSpan;
	require_dropMiddlewareTunnelRequests.dropMiddlewareTunnelRequests(span, spanAttributes, client);
	if (process.env.VERCEL && !isRootSpan && INSTRUMENTATION_SPAN_TYPES.includes(spanAttributes?.["next.span_type"])) rootSpan.setAttribute(_bugtrack_conventions_attributes.FAAS_COLDSTART, true);
	if (isRootSpan && spanAttributes?.["next.span_type"] === "BaseServer.handleRequest" && (0, _bugtrack_core.hasSpanStreamingEnabled)(client)) {
		const method = spanAttributes[_bugtrack_conventions_attributes.HTTP_REQUEST_METHOD] ?? spanAttributes[_bugtrack_conventions_attributes.HTTP_METHOD];
		require_liveRootSpanAdapter.createLiveRootSpanAdapter(span).setName((typeof method === "string" ? method.toUpperCase() : "") || _bugtrack_core.HTTP_SPAN_NAME_FALLBACK);
	}
	if (isRootSpan && spanAttributes?.["next.span_type"] === "Next.request") {
		const segment = require_middlewareSegmentName.getMiddlewareSegment(spanAttributes);
		if (segment) {
			require_liveRootSpanAdapter.createLiveRootSpanAdapter(span).setName(segment.name);
			span.setAttributes({
				[_bugtrack_conventions_attributes.BUGTRACK_SEGMENT_NAME_SOURCE]: "route",
				[_bugtrack_conventions_attributes.URL_TEMPLATE]: segment.route
			});
		}
	}
	maybeHoistRouteToRootSpan(spanAttributes, rootSpan, rootSpanAttributes);
	if (spanAttributes?.["next.span_type"] === "Middleware.execute") handleMiddlewareSpanStart(span, spanAttributes, rootSpan, rootSpanAttributes);
	if (spanAttributes?.["next.span_type"] !== void 0) span.setAttribute(_bugtrack_conventions_attributes.BUGTRACK_ORIGIN, "auto");
	if (isRootSpan) {
		const headers = (0, _bugtrack_core.getIsolationScope)().getScopeData().sdkProcessingMetadata?.normalizedRequest?.headers;
		require_addHeadersAsAttributes.addHeadersAsAttributes(headers, rootSpan);
	}
	require_forkIsolationScopeForRootSpan.maybeForkIsolationScopeForRootSpan(span, spanAttributes);
	require_tracingUtils.maybeEnhanceServerComponentSpanName(span, spanAttributes, rootSpanAttributes, client);
	require_vercelQueuesMonitoring.maybeEnrichQueueProducerSpan(span);
}
exports.NEXTJS_SERVER_IGNORE_SPANS = NEXTJS_SERVER_IGNORE_SPANS;
exports.addNextjsServerSpanHooks = addNextjsServerSpanHooks;
exports.handleOnSpanStart = handleOnSpanStart;

//# sourceMappingURL=serverSpanHooks.js.map