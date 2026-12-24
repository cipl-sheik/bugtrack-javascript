import { GLOBAL_OBJ, _INTERNAL_captureOptionsSetByUser, applySdkMetadata, debug, getClient, getGlobalScope, getVercelEnv, isClientClosed, spanToJSON } from "@bugtrack/core";
import { addServerTimingTraceHeader, getDefaultIntegrations, httpIntegration, init as init$1, pinoIntegration, vercelAIIntegration } from "@bugtrack/node";
import { forwardTunnelRequest, setTunnelDefaults } from "@bugtrack/core/server";
import { instrumentTunnelServers, vercelCronsIntegration } from "@bugtrack/server-utils";
import { DEBUG_BUILD } from "../common/debug-build.js";
import { ATTR_NEXT_SPAN_TYPE } from "../common/nextSpanAttributes.js";
import { getInjectedBasePath } from "../common/utils/basePath.js";
import { devErrorSymbolicationEventProcessor } from "../common/devErrorSymbolicationEventProcessor.js";
import { dropReactControlFlowErrorsEventProcessor } from "../common/utils/dropReactControlFlowErrors.js";
import { getTunnelRouteIgnoreSpans } from "../common/utils/dropMiddlewareTunnelRequests.js";
import { getTunnelRouteServerOptions } from "../common/utils/tunnelPathnameMatch.js";
import { isBuild } from "../common/utils/isBuild.js";
import { isAsyncContextOwnedByCloudflare, isAsyncContextOwnedByNextjsCloudflare, isCloudflareWaitUntilAvailable, setCloudflareWorkerRelease } from "../common/utils/responseEnd.js";
import { showCodingAgentHint } from "./agentHint.js";
import { distDirRewriteFramesIntegration } from "./distDirRewriteFramesIntegration.js";
import { NextBugTrackPropagator, registerNextBugTrackPropagator } from "./nextBugTrackPropagator.js";
import { NEXTJS_SERVER_IGNORE_SPANS, addNextjsServerSpanHooks } from "./serverSpanHooks.js";
import { prepareSafeIdGeneratorContext } from "./prepareSafeIdGeneratorContext.js";
import { nextjsUseCacheIntegration } from "./useCacheInstrumentation.js";
import { serveTunnelIntegration } from "./serveTunnel.js";
import { captureUnderscoreErrorException } from "../common/pages-router-instrumentation/_error.js";
import { startInactiveSpan, startSpan, startSpanManual } from "../common/utils/nextSpan.js";
import "../common/index.js";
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
import { wrapApiHandlerWithBugTrack } from "../common/pages-router-instrumentation/wrapApiHandlerWithBugTrack.js";
import { markPrerendersOnTracerProvider } from "./prerenderContext.js";
export * from "@bugtrack/node";
// src/server/index.ts
const globalWithInjectedValues = GLOBAL_OBJ;
prepareSafeIdGeneratorContext();
/**
* A passthrough error boundary for the server that doesn't depend on any react. Error boundaries don't catch SSR errors
* so they should simply be a passthrough.
*/
const ErrorBoundary = (props) => {
	if (!props.children) return null;
	if (typeof props.children === "function") return props.children();
	return props.children;
};
/**
* A passthrough redux enhancer for the server that doesn't depend on anything from the `@bugtrack/react` package.
*/
function createReduxEnhancer() {
	return (createStore) => createStore;
}
/**
* A passthrough error boundary wrapper for the server that doesn't depend on any react. Error boundaries don't catch
* SSR errors so they should simply be a passthrough.
*/
function withErrorBoundary(WrappedComponent) {
	return WrappedComponent;
}
/**
* Just a passthrough since we're on the server and showing the report dialog on the server doesn't make any sense.
*/
function showReportDialog() {}
/**
* Returns the runtime configuration for the SDK based on the environment.
* When running on OpenNext/Cloudflare, returns cloudflare runtime config.
*/
function getCloudflareRuntimeConfig() {
	if (isCloudflareWaitUntilAvailable()) return { runtime: { name: "cloudflare" } };
}
/** Inits the BugTrack NextJS SDK on node. */
function init(userOptions) {
	prepareSafeIdGeneratorContext();
	if (isBuild()) return;
	const options = _INTERNAL_captureOptionsSetByUser(userOptions);
	if (!DEBUG_BUILD && options.debug) console.warn("[@bugtrack/nextjs] You have enabled `debug: true`, but BugTrack debug logging was removed from your bundle (likely via `bundleSizeOptimizations.excludeDebugStatements: true` or `webpack.treeshake.removeDebugLogging: true`). Set that option to `false` to see BugTrack debug output.");
	const customDefaultIntegrations = getDefaultIntegrations(options).filter((integration) => integration.name !== "Http").concat(httpIntegration({ disableIncomingRequestSpans: true }));
	if (options.enableOpenTelemetrySetup ?? true) process.env.NEXT_OTEL_FETCH_DISABLED = "1";
	const distDirName = process.env._bugtrackRewriteFramesDistDir || globalWithInjectedValues._bugtrackRewriteFramesDistDir;
	if (distDirName) customDefaultIntegrations.push(distDirRewriteFramesIntegration({ distDirName }));
	customDefaultIntegrations.push(nextjsUseCacheIntegration());
	customDefaultIntegrations.push(vercelCronsIntegration({ isRequestSpan: (span) => spanToJSON(span).attributes[ATTR_NEXT_SPAN_TYPE] === "BaseServer.handleRequest" }));
	const cloudflareConfig = getCloudflareRuntimeConfig();
	const opts = {
		environment: options.environment || process.env.BUGTRACK_ENVIRONMENT || getVercelEnv() || process.env.NODE_ENV,
		release: process.env._bugtrackRelease || globalWithInjectedValues._bugtrackRelease,
		defaultIntegrations: customDefaultIntegrations,
		enableOpenTelemetrySetup: true,
		...options,
		...cloudflareConfig
	};
	opts.ignoreSpans = [...opts.ignoreSpans || [], ...NEXTJS_SERVER_IGNORE_SPANS];
	const tunnelRoute = getTunnelRouteServerOptions();
	setTunnelDefaults({
		basePath: getInjectedBasePath(),
		tunnel: tunnelRoute,
		forward: forwardTunnelRequest
	});
	const isServedByVercelTunnelRoute = !!process.env.VERCEL && process.env.VERCEL_ENV !== "development";
	if (tunnelRoute && !isServedByVercelTunnelRoute) instrumentTunnelServers();
	if (DEBUG_BUILD && opts.debug) debug.enable();
	DEBUG_BUILD && debug.log("Initializing SDK...");
	const isOwnedByCloudflare = isAsyncContextOwnedByCloudflare();
	const existingClient = getClient();
	if (existingClient && !isClientClosed(existingClient) && !isOwnedByCloudflare) {
		DEBUG_BUILD && debug.log("SDK already initialized");
		return existingClient;
	}
	applySdkMetadata(opts, "nextjs", ["nextjs", cloudflareConfig ? "cloudflare" : "node"]);
	const client = isOwnedByCloudflare ? void 0 : init$1(opts);
	if (client) {
		showCodingAgentHint(client, opts._experiments?.agentSetupComplete);
		addNextjsServerSpanHooks(client);
		addServerTimingTraceHeader(client);
		const clientOptions = client.getOptions();
		clientOptions.ignoreSpans = [...clientOptions.ignoreSpans || [], ...getTunnelRouteIgnoreSpans(client)];
	} else if (isOwnedByCloudflare) setCloudflareWorkerRelease(opts.release);
	if (client?.traceProvider) registerNextBugTrackPropagator(client.traceProvider);
	let eventProcessorTarget = client;
	if (isOwnedByCloudflare) {
		const globalScope = getGlobalScope();
		eventProcessorTarget = globalScope.getScopeData().eventProcessors.some((processor) => processor.id === "DropReactControlFlowErrors") ? void 0 : globalScope;
	}
	if (!isAsyncContextOwnedByNextjsCloudflare()) eventProcessorTarget?.addEventProcessor(dropReactControlFlowErrorsEventProcessor);
	if (process.env.NODE_ENV === "development") eventProcessorTarget?.addEventProcessor(devErrorSymbolicationEventProcessor);
	try {
		if (process.turbopack || globalWithInjectedValues._bugtrackTurbopack) {
			getGlobalScope().setTag("turbopack", true);
			getGlobalScope().setAttribute("turbopack", true);
		}
	} catch {}
	if (isOwnedByCloudflare) DEBUG_BUILD && debug.log("The client of `withBugTrack` handles this Worker, so `init` creates no client and only applies `release`. Set the other options in `withBugTrack`.");
	else DEBUG_BUILD && debug.log("SDK successfully initialized");
	return client;
}
export { ErrorBoundary, NextBugTrackPropagator, captureRequestError, captureUnderscoreErrorException, createReduxEnhancer, init, markPrerendersOnTracerProvider, pinoIntegration, serveTunnelIntegration, showReportDialog, startInactiveSpan, startSpan, startSpanManual, vercelAIIntegration, withErrorBoundary, withServerActionInstrumentation, wrapApiHandlerWithBugTrack, wrapApiHandlerWithBugTrackVercelCrons, wrapAppGetInitialPropsWithBugTrack, wrapDocumentGetInitialPropsWithBugTrack, wrapErrorGetInitialPropsWithBugTrack, wrapGenerationFunctionWithBugTrack, wrapGetInitialPropsWithBugTrack, wrapGetServerSidePropsWithBugTrack, wrapGetStaticPropsWithBugTrack, wrapMiddlewareWithBugTrack, wrapPageComponentWithBugTrack, wrapRouteHandlerWithBugTrack, wrapServerComponentWithBugTrack };

//# sourceMappingURL=index.js.map