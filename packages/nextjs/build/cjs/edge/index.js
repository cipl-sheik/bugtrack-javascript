Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_vercel_edge = require("@bugtrack/vercel-edge");
let _bugtrack_core_server = require("@bugtrack/core/server");
const require_debug_build = require("../common/debug-build.js");
const require_basePath = require("../common/utils/basePath.js");
const require_nextSpanAttributes = require("../common/nextSpanAttributes.js");
const require_span_attributes_with_logic_attached = require("../common/span-attributes-with-logic-attached.js");
const require_addHeadersAsAttributes = require("../common/utils/addHeadersAsAttributes.js");
const require_backfillHttpResponseStatusCode = require("../common/utils/backfillHttpResponseStatusCode.js");
const require_backfillHttpServerStatus = require("../common/utils/backfillHttpServerStatus.js");
const require_liveRootSpanAdapter = require("../common/utils/liveRootSpanAdapter.js");
const require_dropMiddlewareTunnelRequests = require("../common/utils/dropMiddlewareTunnelRequests.js");
const require_tunnelPathnameMatch = require("../common/utils/tunnelPathnameMatch.js");
const require_forkIsolationScopeForRootSpan = require("../common/utils/forkIsolationScopeForRootSpan.js");
const require_getNormalizedRequestFromAttributes = require("../common/utils/getNormalizedRequestFromAttributes.js");
const require_isBuild = require("../common/utils/isBuild.js");
const require_responseEnd = require("../common/utils/responseEnd.js");
const require_setUrlProcessingMetadata = require("../common/utils/setUrlProcessingMetadata.js");
const require_distDirRewriteFramesIntegration = require("./distDirRewriteFramesIntegration.js");
const require_enhanceMiddlewareRootSpan = require("../common/enhanceMiddlewareRootSpan.js");
const require_middlewareSegmentName = require("../common/utils/middlewareSegmentName.js");
const require_wrapGetStaticPropsWithBugTrack = require("../common/pages-router-instrumentation/wrapGetStaticPropsWithBugTrack.js");
const require_wrapGetInitialPropsWithBugTrack = require("../common/pages-router-instrumentation/wrapGetInitialPropsWithBugTrack.js");
const require_wrapAppGetInitialPropsWithBugTrack = require("../common/pages-router-instrumentation/wrapAppGetInitialPropsWithBugTrack.js");
const require_wrapDocumentGetInitialPropsWithBugTrack = require("../common/pages-router-instrumentation/wrapDocumentGetInitialPropsWithBugTrack.js");
const require_wrapErrorGetInitialPropsWithBugTrack = require("../common/pages-router-instrumentation/wrapErrorGetInitialPropsWithBugTrack.js");
const require_wrapGetServerSidePropsWithBugTrack = require("../common/pages-router-instrumentation/wrapGetServerSidePropsWithBugTrack.js");
const require_wrapServerComponentWithBugTrack = require("../common/wrapServerComponentWithBugTrack.js");
const require_wrapRouteHandlerWithBugTrack = require("../common/wrapRouteHandlerWithBugTrack.js");
const require_wrapApiHandlerWithBugTrackVercelCrons = require("../common/pages-router-instrumentation/wrapApiHandlerWithBugTrackVercelCrons.js");
const require_wrapMiddlewareWithBugTrack = require("../common/wrapMiddlewareWithBugTrack.js");
const require_wrapPageComponentWithBugTrack = require("../common/pages-router-instrumentation/wrapPageComponentWithBugTrack.js");
const require_wrapGenerationFunctionWithBugTrack = require("../common/wrapGenerationFunctionWithBugTrack.js");
const require_withServerActionInstrumentation = require("../common/withServerActionInstrumentation.js");
const require_captureRequestError = require("../common/captureRequestError.js");
const require_enhanceRunHandlerRootSpan = require("./enhanceRunHandlerRootSpan.js");
const require_isolateRequestsOnTracerProvider = require("./isolateRequestsOnTracerProvider.js");
let _bugtrack_conventions_attributes = require("@bugtrack/conventions/attributes");
let _bugtrack_conventions_op = require("@bugtrack/conventions/op");
require("../common/index.js");
const require__error = require("../common/pages-router-instrumentation/_error.js");
const require_pinoIntegrationShim = require("../common/pinoIntegrationShim.js");
const require_vercelAIIntegrationShim = require("../common/vercelAIIntegrationShim.js");
const require_nextSpan = require("../common/utils/nextSpan.js");
const require_wrapApiHandlerWithBugTrack = require("./wrapApiHandlerWithBugTrack.js");
// src/edge/index.ts
const globalWithInjectedValues = _bugtrack_core.GLOBAL_OBJ;
/** Inits the BugTrack NextJS SDK on the Edge Runtime. */
function init(options = {}) {
	if (require_isBuild.isBuild()) return;
	if (!require_debug_build.DEBUG_BUILD && options.debug) console.warn("[@bugtrack/nextjs] You have enabled `debug: true`, but BugTrack debug logging was removed from your bundle (likely via `bundleSizeOptimizations.excludeDebugStatements: true` or `webpack.treeshake.removeDebugLogging: true`). Set that option to `false` to see BugTrack debug output.");
	const customDefaultIntegrations = (0, _bugtrack_vercel_edge.getDefaultIntegrations)();
	const distDirName = process.env._bugtrackRewriteFramesDistDir || globalWithInjectedValues._bugtrackRewriteFramesDistDir;
	if (distDirName) customDefaultIntegrations.push(require_distDirRewriteFramesIntegration.distDirRewriteFramesIntegration({ distDirName }));
	const isRunningOnCloudflare = require_responseEnd.isCloudflareWaitUntilAvailable();
	const opts = {
		defaultIntegrations: customDefaultIntegrations,
		environment: options.environment || process.env.BUGTRACK_ENVIRONMENT,
		release: process.env._bugtrackRelease || globalWithInjectedValues._bugtrackRelease,
		...(0, _bugtrack_core._INTERNAL_captureOptionsSetByUser)(options),
		...isRunningOnCloudflare && { runtime: { name: "cloudflare" } }
	};
	const nextjsIgnoreSpans = [{ attributes: { [require_span_attributes_with_logic_attached.TRANSACTION_ATTR_SHOULD_DROP_TRANSACTION]: true } }];
	opts.ignoreSpans = [...opts.ignoreSpans || [], ...nextjsIgnoreSpans];
	(0, _bugtrack_core_server.setTunnelDefaults)({
		basePath: require_basePath.getInjectedBasePath(),
		tunnel: require_tunnelPathnameMatch.getTunnelRouteServerOptions(),
		forward: _bugtrack_core_server.forwardTunnelRequest
	});
	try {
		if (process.turbopack) {
			(0, _bugtrack_core.getGlobalScope)().setTag("turbopack", true);
			(0, _bugtrack_core.getGlobalScope)().setAttribute("turbopack", true);
		}
	} catch {}
	if (require_responseEnd.isAsyncContextOwnedByCloudflare()) {
		require_responseEnd.setCloudflareWorkerRelease(opts.release);
		require_debug_build.DEBUG_BUILD && _bugtrack_core.debug.log("The client of `withBugTrack` handles this Worker, so `init` creates no client and only applies `release`. Set the other options in `withBugTrack`.");
		return;
	}
	if (isRunningOnCloudflare) (0, _bugtrack_core.applySdkMetadata)(opts, "nextjs", ["nextjs", "cloudflare"]);
	else (0, _bugtrack_core.applySdkMetadata)(opts, "nextjs", ["nextjs", "vercel-edge"]);
	const client = (0, _bugtrack_vercel_edge.init)(opts);
	const traceProvider = client.traceProvider;
	if (traceProvider) require_isolateRequestsOnTracerProvider.isolateRequestsOnTracerProvider(traceProvider);
	const clientOptions = client.getOptions();
	clientOptions.ignoreSpans = [...clientOptions.ignoreSpans || [], ...require_dropMiddlewareTunnelRequests.getTunnelRouteIgnoreSpans(client)];
	client.on("beforeSampling", ({ spanAttributes }) => {
		const spanType = spanAttributes[require_nextSpanAttributes.ATTR_NEXT_SPAN_TYPE];
		if (spanType !== "Middleware.execute" && spanType !== "BaseServer.handleRequest" && spanType !== "Next.request") return;
		const isolationScope = (0, _bugtrack_core.getIsolationScope)();
		isolationScope.setSDKProcessingMetadata({ normalizedRequest: void 0 });
		const normalizedRequest = require_getNormalizedRequestFromAttributes.getNormalizedRequestFromAttributes(spanAttributes);
		if (normalizedRequest) isolationScope.setSDKProcessingMetadata({ normalizedRequest });
	});
	client.on("spanStart", (span) => {
		const spanAttributes = (0, _bugtrack_core.spanToJSON)(span).attributes;
		const rootSpan = (0, _bugtrack_core.getRootSpan)(span);
		const isRootSpan = span === rootSpan;
		require_dropMiddlewareTunnelRequests.dropMiddlewareTunnelRequests(span, spanAttributes, client);
		if (isRootSpan && spanAttributes?.["next.span_type"] === "BaseServer.handleRequest" && (0, _bugtrack_core.hasSpanStreamingEnabled)(client)) {
			const method = spanAttributes[_bugtrack_conventions_attributes.HTTP_REQUEST_METHOD] ?? spanAttributes[_bugtrack_conventions_attributes.HTTP_METHOD];
			require_liveRootSpanAdapter.createLiveRootSpanAdapter(span).setName((typeof method === "string" ? method.toUpperCase() : "") || _bugtrack_core.HTTP_SPAN_NAME_FALLBACK);
		}
		if (spanAttributes?.["next.span_type"] !== void 0) {
			span.setAttribute(_bugtrack_conventions_attributes.BUGTRACK_ORIGIN, "auto");
			span.setAttribute(_bugtrack_conventions_attributes.BUGTRACK_KIND, "server");
		}
		if (spanAttributes?.["next.span_type"] === "Middleware.execute") {
			span.setAttribute(_bugtrack_conventions_attributes.BUGTRACK_OP, _bugtrack_conventions_op.MIDDLEWARE);
			span.setAttribute(_bugtrack_conventions_attributes.BUGTRACK_SEGMENT_NAME_SOURCE, "url");
		}
		const spanType = spanAttributes?.[require_nextSpanAttributes.ATTR_NEXT_SPAN_TYPE];
		if (isRootSpan && (spanType === "Middleware.execute" || spanType === "Next.request")) {
			const segment = require_middlewareSegmentName.getMiddlewareSegment(spanAttributes);
			if (segment) {
				require_liveRootSpanAdapter.createLiveRootSpanAdapter(span).setName(segment.name);
				span.setAttributes({
					[_bugtrack_conventions_attributes.BUGTRACK_SEGMENT_NAME_SOURCE]: "route",
					[_bugtrack_conventions_attributes.URL_TEMPLATE]: segment.route
				});
			}
		}
		if (spanAttributes?.["next.span_type"] === "Node.runHandler" && String(spanAttributes?.["next.span_name"]).startsWith("executing api route (pages)")) {
			span.setAttribute(_bugtrack_conventions_attributes.BUGTRACK_OP, _bugtrack_conventions_op.HTTP_SERVER);
			span.setAttribute(_bugtrack_conventions_attributes.BUGTRACK_SEGMENT_NAME_SOURCE, "route");
		}
		if (spanAttributes?.["next.span_type"] === "BaseServer.handleRequest") span.setAttribute(_bugtrack_conventions_attributes.BUGTRACK_OP, _bugtrack_conventions_op.HTTP_SERVER);
		if (!require_isolateRequestsOnTracerProvider.isRequestIsolated()) require_forkIsolationScopeForRootSpan.maybeForkIsolationScopeForRootSpan(span, spanAttributes);
		if (isRootSpan) {
			const headers = (0, _bugtrack_core.getIsolationScope)().getScopeData().sdkProcessingMetadata?.normalizedRequest?.headers;
			require_addHeadersAsAttributes.addHeadersAsAttributes(headers, rootSpan);
		}
	});
	client.on("preprocessEvent", (event) => {
		require_setUrlProcessingMetadata.setUrlProcessingMetadata(event);
	});
	client.on("spanEnd", (span) => {
		if (span !== (0, _bugtrack_core.getRootSpan)(span)) return;
		const mutableRootSpan = require_liveRootSpanAdapter.createLiveRootSpanAdapter(span);
		require_enhanceMiddlewareRootSpan.enhanceMiddlewareRootSpan(mutableRootSpan);
		require_enhanceRunHandlerRootSpan.enhanceRunHandlerRootSpan(mutableRootSpan);
		require_backfillHttpResponseStatusCode.backfillHttpResponseStatusCode(mutableRootSpan.attributes);
		require_backfillHttpServerStatus.backfillHttpServerStatus(span);
		require_responseEnd.waitUntil(require_responseEnd.flushSafelyWithTimeout());
	});
}
exports.captureRequestError = require_captureRequestError.captureRequestError;
exports.captureUnderscoreErrorException = require__error.captureUnderscoreErrorException;
exports.init = init;
exports.pinoIntegration = require_pinoIntegrationShim.pinoIntegration;
exports.startInactiveSpan = require_nextSpan.startInactiveSpan;
exports.startSpan = require_nextSpan.startSpan;
exports.startSpanManual = require_nextSpan.startSpanManual;
exports.vercelAIIntegration = require_vercelAIIntegrationShim.vercelAIIntegration;
exports.withServerActionInstrumentation = require_withServerActionInstrumentation.withServerActionInstrumentation;
exports.wrapApiHandlerWithBugTrack = require_wrapApiHandlerWithBugTrack.wrapApiHandlerWithBugTrack;
exports.wrapApiHandlerWithBugTrackVercelCrons = require_wrapApiHandlerWithBugTrackVercelCrons.wrapApiHandlerWithBugTrackVercelCrons;
exports.wrapAppGetInitialPropsWithBugTrack = require_wrapAppGetInitialPropsWithBugTrack.wrapAppGetInitialPropsWithBugTrack;
exports.wrapDocumentGetInitialPropsWithBugTrack = require_wrapDocumentGetInitialPropsWithBugTrack.wrapDocumentGetInitialPropsWithBugTrack;
exports.wrapErrorGetInitialPropsWithBugTrack = require_wrapErrorGetInitialPropsWithBugTrack.wrapErrorGetInitialPropsWithBugTrack;
exports.wrapGenerationFunctionWithBugTrack = require_wrapGenerationFunctionWithBugTrack.wrapGenerationFunctionWithBugTrack;
exports.wrapGetInitialPropsWithBugTrack = require_wrapGetInitialPropsWithBugTrack.wrapGetInitialPropsWithBugTrack;
exports.wrapGetServerSidePropsWithBugTrack = require_wrapGetServerSidePropsWithBugTrack.wrapGetServerSidePropsWithBugTrack;
exports.wrapGetStaticPropsWithBugTrack = require_wrapGetStaticPropsWithBugTrack.wrapGetStaticPropsWithBugTrack;
exports.wrapMiddlewareWithBugTrack = require_wrapMiddlewareWithBugTrack.wrapMiddlewareWithBugTrack;
exports.wrapPageComponentWithBugTrack = require_wrapPageComponentWithBugTrack.wrapPageComponentWithBugTrack;
exports.wrapRouteHandlerWithBugTrack = require_wrapRouteHandlerWithBugTrack.wrapRouteHandlerWithBugTrack;
exports.wrapServerComponentWithBugTrack = require_wrapServerComponentWithBugTrack.wrapServerComponentWithBugTrack;
Object.prototype.hasOwnProperty.call(_bugtrack_vercel_edge, "__proto__") && !Object.prototype.hasOwnProperty.call(exports, "__proto__") && Object.defineProperty(exports, "__proto__", {
	enumerable: true,
	value: _bugtrack_vercel_edge["__proto__"]
});
Object.keys(_bugtrack_vercel_edge).forEach(function(k) {
	if (k !== "default" && !Object.prototype.hasOwnProperty.call(exports, k)) exports[k] = _bugtrack_vercel_edge[k];
});

//# sourceMappingURL=index.js.map