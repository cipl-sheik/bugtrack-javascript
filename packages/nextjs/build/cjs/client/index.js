Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
require("../_virtual/core/_rolldown/runtime.js");
let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_react = require("@bugtrack/react");
const require_debug_build = require("../common/debug-build.js");
const require_devErrorSymbolicationEventProcessor = require("../common/devErrorSymbolicationEventProcessor.js");
const require_getVercelEnv = require("../common/getVercelEnv.js");
const require_nextNavigationErrorUtils = require("../common/nextNavigationErrorUtils.js");
const require_basePath = require("../common/utils/basePath.js");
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
const require_browserTracingIntegration = require("./browserTracingIntegration.js");
const require_clientNormalizationIntegration = require("./clientNormalizationIntegration.js");
const require_release = require("./release.js");
const require_routeProvider = require("./routing/routeProvider.js");
const require_tunnelRoute = require("./tunnelRoute.js");
const require_turbopackRuntimeMetadata = require("./turbopackRuntimeMetadata.js");
require("../common/index.js");
const require__error = require("../common/pages-router-instrumentation/_error.js");
const require_appRouterRoutingInstrumentation = require("./routing/appRouterRoutingInstrumentation.js");
// src/client/index.ts
const globalWithInjectedValues = _bugtrack_core.GLOBAL_OBJ;
/** Inits the BugTrack NextJS SDK on the browser with the React SDK. */
function init(userOptions) {
	const options = (0, _bugtrack_core._INTERNAL_captureOptionsSetByUser)(userOptions);
	if (!require_debug_build.DEBUG_BUILD && options.debug) (0, _bugtrack_core.consoleSandbox)(() => {
		console.warn("[@bugtrack/nextjs] You have enabled `debug: true`, but BugTrack debug logging was removed from your bundle (likely via `bundleSizeOptimizations.excludeDebugStatements: true` or `webpack.treeshake.removeDebugLogging: true`). Set that option to `false` to see BugTrack debug output.");
	});
	const opts = {
		environment: options.environment || process.env.BUGTRACK_ENVIRONMENT || require_getVercelEnv.getClientVercelEnv() || process.env.NODE_ENV,
		defaultIntegrations: getDefaultIntegrations(options),
		release: process.env._bugtrackRelease || globalWithInjectedValues._bugtrackRelease || require_release.getServerTimingRelease(),
		routeProvider: require_routeProvider.createNextRouteProvider(),
		...options
	};
	if (process.env._bugtrackTracing === "false") {
		delete opts.tracesSampleRate;
		delete opts.tracesSampler;
	}
	require_tunnelRoute.applyTunnelRouteOption(opts);
	const tunnelDefaults = { basePath: require_basePath.getInjectedBasePath() };
	if (process.env._bugtrackTrailingSlash) tunnelDefaults.trailingSlash = true;
	opts.tunnel = (0, _bugtrack_core.applyBrowserTunnelDefaults)(opts.tunnel, tunnelDefaults);
	(0, _bugtrack_core.applySdkMetadata)(opts, "nextjs", ["nextjs", "react"]);
	const nextJsVersion = globalWithInjectedValues._bugtrackNextJsVersion;
	if (nextJsVersion) opts._metadata = {
		...opts._metadata,
		frameworks: {
			...opts._metadata?.frameworks,
			next: nextJsVersion
		}
	};
	opts.ignoreSpans = [...opts.ignoreSpans || [], /^\/404$/];
	const client = (0, _bugtrack_react.init)(opts);
	const filterNextRedirectError = (event, hint) => require_nextNavigationErrorUtils.isRedirectNavigationError(hint?.originalException) || event.exception?.values?.[0]?.value === "NEXT_REDIRECT" ? null : event;
	filterNextRedirectError.id = "NextRedirectErrorFilter";
	client?.addEventProcessor(filterNextRedirectError);
	if (process.env.NODE_ENV === "development") client?.addEventProcessor(require_devErrorSymbolicationEventProcessor.devErrorSymbolicationEventProcessor);
	try {
		if (process.turbopack) {
			(0, _bugtrack_core.getGlobalScope)().setTag("turbopack", true);
			require_turbopackRuntimeMetadata.tagTurbopackRuntime();
		}
	} catch {}
	return client;
}
function getDefaultIntegrations(options) {
	const customDefaultIntegrations = (0, _bugtrack_react.getDefaultIntegrations)(options);
	if (process.env._bugtrackTracing !== "false" && (typeof __BUGTRACK_TRACING__ === "undefined" || __BUGTRACK_TRACING__)) customDefaultIntegrations.push(require_browserTracingIntegration.browserTracingIntegration());
	const rewriteFramesAssetPrefixPath = process.env._bugtrackRewriteFramesAssetPrefixPath || globalWithInjectedValues._bugtrackRewriteFramesAssetPrefixPath || "";
	const assetPrefix = process.env._bugtrackAssetPrefix || globalWithInjectedValues._bugtrackAssetPrefix;
	const basePath = require_basePath.getInjectedBasePath();
	const experimentalThirdPartyOriginStackFrames = process.env._experimentalThirdPartyOriginStackFrames === "true" || globalWithInjectedValues._experimentalThirdPartyOriginStackFrames === "true";
	customDefaultIntegrations.push(require_clientNormalizationIntegration.nextjsClientStackFrameNormalizationIntegration({
		assetPrefix,
		basePath,
		rewriteFramesAssetPrefixPath,
		experimentalThirdPartyOriginStackFrames
	}));
	return customDefaultIntegrations;
}
exports.browserTracingIntegration = require_browserTracingIntegration.browserTracingIntegration;
exports.captureRequestError = require_captureRequestError.captureRequestError;
exports.captureRouterTransitionStart = require_appRouterRoutingInstrumentation.captureRouterTransitionStart;
exports.captureUnderscoreErrorException = require__error.captureUnderscoreErrorException;
exports.init = init;
exports.withServerActionInstrumentation = require_withServerActionInstrumentation.withServerActionInstrumentation;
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
Object.prototype.hasOwnProperty.call(_bugtrack_react, "__proto__") && !Object.prototype.hasOwnProperty.call(exports, "__proto__") && Object.defineProperty(exports, "__proto__", {
	enumerable: true,
	value: _bugtrack_react["__proto__"]
});
Object.keys(_bugtrack_react).forEach(function(k) {
	if (k !== "default" && !Object.prototype.hasOwnProperty.call(exports, k)) exports[k] = _bugtrack_react[k];
});

//# sourceMappingURL=index.js.map