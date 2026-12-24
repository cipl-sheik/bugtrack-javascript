Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
require("../_virtual/core/_rolldown/runtime.js");
let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_node = require("@bugtrack/node");
let _bugtrack_core_server = require("@bugtrack/core/server");
let _bugtrack_server_utils = require("@bugtrack/server-utils");
const require_debug_build = require("../common/debug-build.js");
const require_nextSpanAttributes = require("../common/nextSpanAttributes.js");
const require_basePath = require("../common/utils/basePath.js");
const require_devErrorSymbolicationEventProcessor = require("../common/devErrorSymbolicationEventProcessor.js");
const require_dropReactControlFlowErrors = require("../common/utils/dropReactControlFlowErrors.js");
const require_dropMiddlewareTunnelRequests = require("../common/utils/dropMiddlewareTunnelRequests.js");
const require_tunnelPathnameMatch = require("../common/utils/tunnelPathnameMatch.js");
const require_isBuild = require("../common/utils/isBuild.js");
const require_responseEnd = require("../common/utils/responseEnd.js");
const require_agentHint = require("./agentHint.js");
const require_distDirRewriteFramesIntegration = require("./distDirRewriteFramesIntegration.js");
const require_nextBugTrackPropagator = require("./nextBugTrackPropagator.js");
const require_serverSpanHooks = require("./serverSpanHooks.js");
const require_prepareSafeIdGeneratorContext = require("./prepareSafeIdGeneratorContext.js");
const require_useCacheInstrumentation = require("./useCacheInstrumentation.js");
const require_serveTunnel = require("./serveTunnel.js");
const require__error = require("../common/pages-router-instrumentation/_error.js");
const require_nextSpan = require("../common/utils/nextSpan.js");
require("../common/index.js");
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
const require_wrapApiHandlerWithBugTrack = require("../common/pages-router-instrumentation/wrapApiHandlerWithBugTrack.js");
const require_prerenderContext = require("./prerenderContext.js");
// src/server/index.ts
const globalWithInjectedValues = _bugtrack_core.GLOBAL_OBJ;
require_prepareSafeIdGeneratorContext.prepareSafeIdGeneratorContext();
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
	if (require_responseEnd.isCloudflareWaitUntilAvailable()) return { runtime: { name: "cloudflare" } };
}
/** Inits the BugTrack NextJS SDK on node. */
function init(userOptions) {
	require_prepareSafeIdGeneratorContext.prepareSafeIdGeneratorContext();
	if (require_isBuild.isBuild()) return;
	const options = (0, _bugtrack_core._INTERNAL_captureOptionsSetByUser)(userOptions);
	if (!require_debug_build.DEBUG_BUILD && options.debug) console.warn("[@bugtrack/nextjs] You have enabled `debug: true`, but BugTrack debug logging was removed from your bundle (likely via `bundleSizeOptimizations.excludeDebugStatements: true` or `webpack.treeshake.removeDebugLogging: true`). Set that option to `false` to see BugTrack debug output.");
	const customDefaultIntegrations = (0, _bugtrack_node.getDefaultIntegrations)(options).filter((integration) => integration.name !== "Http").concat((0, _bugtrack_node.httpIntegration)({ disableIncomingRequestSpans: true }));
	if (options.enableOpenTelemetrySetup ?? true) process.env.NEXT_OTEL_FETCH_DISABLED = "1";
	const distDirName = process.env._bugtrackRewriteFramesDistDir || globalWithInjectedValues._bugtrackRewriteFramesDistDir;
	if (distDirName) customDefaultIntegrations.push(require_distDirRewriteFramesIntegration.distDirRewriteFramesIntegration({ distDirName }));
	customDefaultIntegrations.push(require_useCacheInstrumentation.nextjsUseCacheIntegration());
	customDefaultIntegrations.push((0, _bugtrack_server_utils.vercelCronsIntegration)({ isRequestSpan: (span) => (0, _bugtrack_core.spanToJSON)(span).attributes[require_nextSpanAttributes.ATTR_NEXT_SPAN_TYPE] === "BaseServer.handleRequest" }));
	const cloudflareConfig = getCloudflareRuntimeConfig();
	const opts = {
		environment: options.environment || process.env.BUGTRACK_ENVIRONMENT || (0, _bugtrack_core.getVercelEnv)() || process.env.NODE_ENV,
		release: process.env._bugtrackRelease || globalWithInjectedValues._bugtrackRelease,
		defaultIntegrations: customDefaultIntegrations,
		enableOpenTelemetrySetup: true,
		...options,
		...cloudflareConfig
	};
	opts.ignoreSpans = [...opts.ignoreSpans || [], ...require_serverSpanHooks.NEXTJS_SERVER_IGNORE_SPANS];
	const tunnelRoute = require_tunnelPathnameMatch.getTunnelRouteServerOptions();
	(0, _bugtrack_core_server.setTunnelDefaults)({
		basePath: require_basePath.getInjectedBasePath(),
		tunnel: tunnelRoute,
		forward: _bugtrack_core_server.forwardTunnelRequest
	});
	const isServedByVercelTunnelRoute = !!process.env.VERCEL && process.env.VERCEL_ENV !== "development";
	if (tunnelRoute && !isServedByVercelTunnelRoute) (0, _bugtrack_server_utils.instrumentTunnelServers)();
	if (require_debug_build.DEBUG_BUILD && opts.debug) _bugtrack_core.debug.enable();
	require_debug_build.DEBUG_BUILD && _bugtrack_core.debug.log("Initializing SDK...");
	const isOwnedByCloudflare = require_responseEnd.isAsyncContextOwnedByCloudflare();
	const existingClient = (0, _bugtrack_core.getClient)();
	if (existingClient && !(0, _bugtrack_core.isClientClosed)(existingClient) && !isOwnedByCloudflare) {
		require_debug_build.DEBUG_BUILD && _bugtrack_core.debug.log("SDK already initialized");
		return existingClient;
	}
	(0, _bugtrack_core.applySdkMetadata)(opts, "nextjs", ["nextjs", cloudflareConfig ? "cloudflare" : "node"]);
	const client = isOwnedByCloudflare ? void 0 : (0, _bugtrack_node.init)(opts);
	if (client) {
		require_agentHint.showCodingAgentHint(client, opts._experiments?.agentSetupComplete);
		require_serverSpanHooks.addNextjsServerSpanHooks(client);
		(0, _bugtrack_node.addServerTimingTraceHeader)(client);
		const clientOptions = client.getOptions();
		clientOptions.ignoreSpans = [...clientOptions.ignoreSpans || [], ...require_dropMiddlewareTunnelRequests.getTunnelRouteIgnoreSpans(client)];
	} else if (isOwnedByCloudflare) require_responseEnd.setCloudflareWorkerRelease(opts.release);
	if (client?.traceProvider) require_nextBugTrackPropagator.registerNextBugTrackPropagator(client.traceProvider);
	let eventProcessorTarget = client;
	if (isOwnedByCloudflare) {
		const globalScope = (0, _bugtrack_core.getGlobalScope)();
		eventProcessorTarget = globalScope.getScopeData().eventProcessors.some((processor) => processor.id === "DropReactControlFlowErrors") ? void 0 : globalScope;
	}
	if (!require_responseEnd.isAsyncContextOwnedByNextjsCloudflare()) eventProcessorTarget?.addEventProcessor(require_dropReactControlFlowErrors.dropReactControlFlowErrorsEventProcessor);
	if (process.env.NODE_ENV === "development") eventProcessorTarget?.addEventProcessor(require_devErrorSymbolicationEventProcessor.devErrorSymbolicationEventProcessor);
	try {
		if (process.turbopack || globalWithInjectedValues._bugtrackTurbopack) {
			(0, _bugtrack_core.getGlobalScope)().setTag("turbopack", true);
			(0, _bugtrack_core.getGlobalScope)().setAttribute("turbopack", true);
		}
	} catch {}
	if (isOwnedByCloudflare) require_debug_build.DEBUG_BUILD && _bugtrack_core.debug.log("The client of `withBugTrack` handles this Worker, so `init` creates no client and only applies `release`. Set the other options in `withBugTrack`.");
	else require_debug_build.DEBUG_BUILD && _bugtrack_core.debug.log("SDK successfully initialized");
	return client;
}
exports.ErrorBoundary = ErrorBoundary;
exports.NextBugTrackPropagator = require_nextBugTrackPropagator.NextBugTrackPropagator;
exports.captureRequestError = require_captureRequestError.captureRequestError;
exports.captureUnderscoreErrorException = require__error.captureUnderscoreErrorException;
exports.createReduxEnhancer = createReduxEnhancer;
exports.init = init;
exports.markPrerendersOnTracerProvider = require_prerenderContext.markPrerendersOnTracerProvider;
exports.pinoIntegration = _bugtrack_node.pinoIntegration;
exports.serveTunnelIntegration = require_serveTunnel.serveTunnelIntegration;
exports.showReportDialog = showReportDialog;
exports.startInactiveSpan = require_nextSpan.startInactiveSpan;
exports.startSpan = require_nextSpan.startSpan;
exports.startSpanManual = require_nextSpan.startSpanManual;
exports.vercelAIIntegration = _bugtrack_node.vercelAIIntegration;
exports.withErrorBoundary = withErrorBoundary;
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
Object.prototype.hasOwnProperty.call(_bugtrack_node, "__proto__") && !Object.prototype.hasOwnProperty.call(exports, "__proto__") && Object.defineProperty(exports, "__proto__", {
	enumerable: true,
	value: _bugtrack_node["__proto__"]
});
Object.keys(_bugtrack_node).forEach(function(k) {
	if (k !== "default" && !Object.prototype.hasOwnProperty.call(exports, k)) exports[k] = _bugtrack_node[k];
});

//# sourceMappingURL=index.js.map