import { GLOBAL_OBJ, HTTP_SPAN_NAME_FALLBACK, _INTERNAL_captureOptionsSetByUser, applySdkMetadata, debug, getGlobalScope, getIsolationScope, getRootSpan, hasSpanStreamingEnabled, spanToJSON } from "@bugtrack/core";
import { getDefaultIntegrations, init as init$1 } from "@bugtrack/vercel-edge";
import { forwardTunnelRequest, setTunnelDefaults } from "@bugtrack/core/server";
import { DEBUG_BUILD } from "../common/debug-build.js";
import { getInjectedBasePath } from "../common/utils/basePath.js";
import { ATTR_NEXT_SPAN_TYPE } from "../common/nextSpanAttributes.js";
import { TRANSACTION_ATTR_SHOULD_DROP_TRANSACTION } from "../common/span-attributes-with-logic-attached.js";
import { addHeadersAsAttributes } from "../common/utils/addHeadersAsAttributes.js";
import { backfillHttpResponseStatusCode } from "../common/utils/backfillHttpResponseStatusCode.js";
import { backfillHttpServerStatus } from "../common/utils/backfillHttpServerStatus.js";
import { createLiveRootSpanAdapter } from "../common/utils/liveRootSpanAdapter.js";
import { dropMiddlewareTunnelRequests, getTunnelRouteIgnoreSpans } from "../common/utils/dropMiddlewareTunnelRequests.js";
import { getTunnelRouteServerOptions } from "../common/utils/tunnelPathnameMatch.js";
import { maybeForkIsolationScopeForRootSpan } from "../common/utils/forkIsolationScopeForRootSpan.js";
import { getNormalizedRequestFromAttributes } from "../common/utils/getNormalizedRequestFromAttributes.js";
import { isBuild } from "../common/utils/isBuild.js";
import { flushSafelyWithTimeout, isAsyncContextOwnedByCloudflare, isCloudflareWaitUntilAvailable, setCloudflareWorkerRelease, waitUntil } from "../common/utils/responseEnd.js";
import { setUrlProcessingMetadata } from "../common/utils/setUrlProcessingMetadata.js";
import { distDirRewriteFramesIntegration } from "./distDirRewriteFramesIntegration.js";
import { enhanceMiddlewareRootSpan } from "../common/enhanceMiddlewareRootSpan.js";
import { getMiddlewareSegment } from "../common/utils/middlewareSegmentName.js";
import { wrapGetStaticPropsWithBugTrack } from "../common/pages-router-instrumentation/wrapGetStaticPropsWithBugTrack.js";
import { wrapGetInitialPropsWithBugTrack } from "../common/pages-router-instrumentation/wrapGetInitialPropsWithBugTrack.js";
import { wrapAppGetInitialPropsWithBugTrack } from "../common/pages-router-instrumentation/wrapAppGetInitialPropsWithBugTrack.js";
import { wrapDocumentGetInitialPropsWithBugTrack } from "../common/pages-router-instrumentation/wrapDocumentGetInitialPropsWithBugTrack.js";
import { wrapErrorGetInitialPropsWithBugTrack } from "../common/pages-router-instrumentation/wrapErrorGetInitialPropsWithBugTrack.js";
import { wrapGetServerSidePropsWithBugTrack } from "../common/pages-router-instrumentation/wrapGetServerSidePropsWithBugTrack.js";
import { wrapServerComponentWithBugTrack } from "../common/wrapServerComponentWithBugTrack.js";
import { wrapRouteHandlerWithBugTrack } from "../common/wrapRouteHandlerWithBugTrack.js";
import { wrapApiHandlerWithBugTrackVercelCrons } from "../common/pages-router-instrumentation/wrapApiHandlerWithBugTrackVercelCrons.js";
import { wrapMiddlewareWithBugTrack } from "../common/wrapMiddlewareWithBugTrack.js";
import { wrapPageComponentWithBugTrack } from "../common/pages-router-instrumentation/wrapPageComponentWithBugTrack.js";
import { wrapGenerationFunctionWithBugTrack } from "../common/wrapGenerationFunctionWithBugTrack.js";
import { withServerActionInstrumentation } from "../common/withServerActionInstrumentation.js";
import { captureRequestError } from "../common/captureRequestError.js";
import { enhanceRunHandlerRootSpan } from "./enhanceRunHandlerRootSpan.js";
import { isRequestIsolated, isolateRequestsOnTracerProvider } from "./isolateRequestsOnTracerProvider.js";
import { BUGTRACK_KIND, BUGTRACK_OP, BUGTRACK_ORIGIN, BUGTRACK_SEGMENT_NAME_SOURCE, HTTP_METHOD, HTTP_REQUEST_METHOD, URL_TEMPLATE } from "@bugtrack/conventions/attributes";
import { HTTP_SERVER, MIDDLEWARE } from "@bugtrack/conventions/op";
import "../common/index.js";
import { captureUnderscoreErrorException } from "../common/pages-router-instrumentation/_error.js";
import { pinoIntegration } from "../common/pinoIntegrationShim.js";
import { vercelAIIntegration } from "../common/vercelAIIntegrationShim.js";
import { startInactiveSpan, startSpan, startSpanManual } from "../common/utils/nextSpan.js";
import { wrapApiHandlerWithBugTrack } from "./wrapApiHandlerWithBugTrack.js";
export * from "@bugtrack/vercel-edge";
// src/edge/index.ts
const globalWithInjectedValues = GLOBAL_OBJ;
/** Inits the BugTrack NextJS SDK on the Edge Runtime. */
function init(options = {}) {
	if (isBuild()) return;
	if (!DEBUG_BUILD && options.debug) console.warn("[@bugtrack/nextjs] You have enabled `debug: true`, but BugTrack debug logging was removed from your bundle (likely via `bundleSizeOptimizations.excludeDebugStatements: true` or `webpack.treeshake.removeDebugLogging: true`). Set that option to `false` to see BugTrack debug output.");
	const customDefaultIntegrations = getDefaultIntegrations();
	const distDirName = process.env._bugtrackRewriteFramesDistDir || globalWithInjectedValues._bugtrackRewriteFramesDistDir;
	if (distDirName) customDefaultIntegrations.push(distDirRewriteFramesIntegration({ distDirName }));
	const isRunningOnCloudflare = isCloudflareWaitUntilAvailable();
	const opts = {
		defaultIntegrations: customDefaultIntegrations,
		environment: options.environment || process.env.BUGTRACK_ENVIRONMENT,
		release: process.env._bugtrackRelease || globalWithInjectedValues._bugtrackRelease,
		..._INTERNAL_captureOptionsSetByUser(options),
		...isRunningOnCloudflare && { runtime: { name: "cloudflare" } }
	};
	const nextjsIgnoreSpans = [{ attributes: { [TRANSACTION_ATTR_SHOULD_DROP_TRANSACTION]: true } }];
	opts.ignoreSpans = [...opts.ignoreSpans || [], ...nextjsIgnoreSpans];
	setTunnelDefaults({
		basePath: getInjectedBasePath(),
		tunnel: getTunnelRouteServerOptions(),
		forward: forwardTunnelRequest
	});
	try {
		if (process.turbopack) {
			getGlobalScope().setTag("turbopack", true);
			getGlobalScope().setAttribute("turbopack", true);
		}
	} catch {}
	if (isAsyncContextOwnedByCloudflare()) {
		setCloudflareWorkerRelease(opts.release);
		DEBUG_BUILD && debug.log("The client of `withBugTrack` handles this Worker, so `init` creates no client and only applies `release`. Set the other options in `withBugTrack`.");
		return;
	}
	if (isRunningOnCloudflare) applySdkMetadata(opts, "nextjs", ["nextjs", "cloudflare"]);
	else applySdkMetadata(opts, "nextjs", ["nextjs", "vercel-edge"]);
	const client = init$1(opts);
	const traceProvider = client.traceProvider;
	if (traceProvider) isolateRequestsOnTracerProvider(traceProvider);
	const clientOptions = client.getOptions();
	clientOptions.ignoreSpans = [...clientOptions.ignoreSpans || [], ...getTunnelRouteIgnoreSpans(client)];
	client.on("beforeSampling", ({ spanAttributes }) => {
		const spanType = spanAttributes[ATTR_NEXT_SPAN_TYPE];
		if (spanType !== "Middleware.execute" && spanType !== "BaseServer.handleRequest" && spanType !== "Next.request") return;
		const isolationScope = getIsolationScope();
		isolationScope.setSDKProcessingMetadata({ normalizedRequest: void 0 });
		const normalizedRequest = getNormalizedRequestFromAttributes(spanAttributes);
		if (normalizedRequest) isolationScope.setSDKProcessingMetadata({ normalizedRequest });
	});
	client.on("spanStart", (span) => {
		const spanAttributes = spanToJSON(span).attributes;
		const rootSpan = getRootSpan(span);
		const isRootSpan = span === rootSpan;
		dropMiddlewareTunnelRequests(span, spanAttributes, client);
		if (isRootSpan && spanAttributes?.["next.span_type"] === "BaseServer.handleRequest" && hasSpanStreamingEnabled(client)) {
			const method = spanAttributes[HTTP_REQUEST_METHOD] ?? spanAttributes[HTTP_METHOD];
			createLiveRootSpanAdapter(span).setName((typeof method === "string" ? method.toUpperCase() : "") || HTTP_SPAN_NAME_FALLBACK);
		}
		if (spanAttributes?.["next.span_type"] !== void 0) {
			span.setAttribute(BUGTRACK_ORIGIN, "auto");
			span.setAttribute(BUGTRACK_KIND, "server");
		}
		if (spanAttributes?.["next.span_type"] === "Middleware.execute") {
			span.setAttribute(BUGTRACK_OP, MIDDLEWARE);
			span.setAttribute(BUGTRACK_SEGMENT_NAME_SOURCE, "url");
		}
		const spanType = spanAttributes?.[ATTR_NEXT_SPAN_TYPE];
		if (isRootSpan && (spanType === "Middleware.execute" || spanType === "Next.request")) {
			const segment = getMiddlewareSegment(spanAttributes);
			if (segment) {
				createLiveRootSpanAdapter(span).setName(segment.name);
				span.setAttributes({
					[BUGTRACK_SEGMENT_NAME_SOURCE]: "route",
					[URL_TEMPLATE]: segment.route
				});
			}
		}
		if (spanAttributes?.["next.span_type"] === "Node.runHandler" && String(spanAttributes?.["next.span_name"]).startsWith("executing api route (pages)")) {
			span.setAttribute(BUGTRACK_OP, HTTP_SERVER);
			span.setAttribute(BUGTRACK_SEGMENT_NAME_SOURCE, "route");
		}
		if (spanAttributes?.["next.span_type"] === "BaseServer.handleRequest") span.setAttribute(BUGTRACK_OP, HTTP_SERVER);
		if (!isRequestIsolated()) maybeForkIsolationScopeForRootSpan(span, spanAttributes);
		if (isRootSpan) {
			const headers = getIsolationScope().getScopeData().sdkProcessingMetadata?.normalizedRequest?.headers;
			addHeadersAsAttributes(headers, rootSpan);
		}
	});
	client.on("preprocessEvent", (event) => {
		setUrlProcessingMetadata(event);
	});
	client.on("spanEnd", (span) => {
		if (span !== getRootSpan(span)) return;
		const mutableRootSpan = createLiveRootSpanAdapter(span);
		enhanceMiddlewareRootSpan(mutableRootSpan);
		enhanceRunHandlerRootSpan(mutableRootSpan);
		backfillHttpResponseStatusCode(mutableRootSpan.attributes);
		backfillHttpServerStatus(span);
		waitUntil(flushSafelyWithTimeout());
	});
}
export { captureRequestError, captureUnderscoreErrorException, init, pinoIntegration, startInactiveSpan, startSpan, startSpanManual, vercelAIIntegration, withServerActionInstrumentation, wrapApiHandlerWithBugTrack, wrapApiHandlerWithBugTrackVercelCrons, wrapAppGetInitialPropsWithBugTrack, wrapDocumentGetInitialPropsWithBugTrack, wrapErrorGetInitialPropsWithBugTrack, wrapGenerationFunctionWithBugTrack, wrapGetInitialPropsWithBugTrack, wrapGetServerSidePropsWithBugTrack, wrapGetStaticPropsWithBugTrack, wrapMiddlewareWithBugTrack, wrapPageComponentWithBugTrack, wrapRouteHandlerWithBugTrack, wrapServerComponentWithBugTrack };

//# sourceMappingURL=index.js.map