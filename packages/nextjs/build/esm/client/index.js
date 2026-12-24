import { GLOBAL_OBJ, _INTERNAL_captureOptionsSetByUser, applyBrowserTunnelDefaults, applySdkMetadata, consoleSandbox, getGlobalScope } from "@bugtrack/core";
import { getDefaultIntegrations as getDefaultIntegrations$1, init as init$1 } from "@bugtrack/react";
import { DEBUG_BUILD } from "../common/debug-build.js";
import { devErrorSymbolicationEventProcessor } from "../common/devErrorSymbolicationEventProcessor.js";
import { getClientVercelEnv } from "../common/getVercelEnv.js";
import { isRedirectNavigationError } from "../common/nextNavigationErrorUtils.js";
import { getInjectedBasePath } from "../common/utils/basePath.js";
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
import { browserTracingIntegration } from "./browserTracingIntegration.js";
import { nextjsClientStackFrameNormalizationIntegration } from "./clientNormalizationIntegration.js";
import { getServerTimingRelease } from "./release.js";
import { createNextRouteProvider } from "./routing/routeProvider.js";
import { applyTunnelRouteOption } from "./tunnelRoute.js";
import { tagTurbopackRuntime } from "./turbopackRuntimeMetadata.js";
import "../common/index.js";
import { captureUnderscoreErrorException } from "../common/pages-router-instrumentation/_error.js";
import { captureRouterTransitionStart } from "./routing/appRouterRoutingInstrumentation.js";
export * from "@bugtrack/react";
// src/client/index.ts
const globalWithInjectedValues = GLOBAL_OBJ;
/** Inits the BugTrack NextJS SDK on the browser with the React SDK. */
function init(userOptions) {
	const options = _INTERNAL_captureOptionsSetByUser(userOptions);
	if (!DEBUG_BUILD && options.debug) consoleSandbox(() => {
		console.warn("[@bugtrack/nextjs] You have enabled `debug: true`, but BugTrack debug logging was removed from your bundle (likely via `bundleSizeOptimizations.excludeDebugStatements: true` or `webpack.treeshake.removeDebugLogging: true`). Set that option to `false` to see BugTrack debug output.");
	});
	const opts = {
		environment: options.environment || process.env.BUGTRACK_ENVIRONMENT || getClientVercelEnv() || process.env.NODE_ENV,
		defaultIntegrations: getDefaultIntegrations(options),
		release: process.env._bugtrackRelease || globalWithInjectedValues._bugtrackRelease || getServerTimingRelease(),
		routeProvider: createNextRouteProvider(),
		...options
	};
	if (process.env._bugtrackTracing === "false") {
		delete opts.tracesSampleRate;
		delete opts.tracesSampler;
	}
	applyTunnelRouteOption(opts);
	const tunnelDefaults = { basePath: getInjectedBasePath() };
	if (process.env._bugtrackTrailingSlash) tunnelDefaults.trailingSlash = true;
	opts.tunnel = applyBrowserTunnelDefaults(opts.tunnel, tunnelDefaults);
	applySdkMetadata(opts, "nextjs", ["nextjs", "react"]);
	const nextJsVersion = globalWithInjectedValues._bugtrackNextJsVersion;
	if (nextJsVersion) opts._metadata = {
		...opts._metadata,
		frameworks: {
			...opts._metadata?.frameworks,
			next: nextJsVersion
		}
	};
	opts.ignoreSpans = [...opts.ignoreSpans || [], /^\/404$/];
	const client = init$1(opts);
	const filterNextRedirectError = (event, hint) => isRedirectNavigationError(hint?.originalException) || event.exception?.values?.[0]?.value === "NEXT_REDIRECT" ? null : event;
	filterNextRedirectError.id = "NextRedirectErrorFilter";
	client?.addEventProcessor(filterNextRedirectError);
	if (process.env.NODE_ENV === "development") client?.addEventProcessor(devErrorSymbolicationEventProcessor);
	try {
		if (process.turbopack) {
			getGlobalScope().setTag("turbopack", true);
			tagTurbopackRuntime();
		}
	} catch {}
	return client;
}
function getDefaultIntegrations(options) {
	const customDefaultIntegrations = getDefaultIntegrations$1(options);
	if (process.env._bugtrackTracing !== "false" && (typeof __BUGTRACK_TRACING__ === "undefined" || __BUGTRACK_TRACING__)) customDefaultIntegrations.push(browserTracingIntegration());
	const rewriteFramesAssetPrefixPath = process.env._bugtrackRewriteFramesAssetPrefixPath || globalWithInjectedValues._bugtrackRewriteFramesAssetPrefixPath || "";
	const assetPrefix = process.env._bugtrackAssetPrefix || globalWithInjectedValues._bugtrackAssetPrefix;
	const basePath = getInjectedBasePath();
	const experimentalThirdPartyOriginStackFrames = process.env._experimentalThirdPartyOriginStackFrames === "true" || globalWithInjectedValues._experimentalThirdPartyOriginStackFrames === "true";
	customDefaultIntegrations.push(nextjsClientStackFrameNormalizationIntegration({
		assetPrefix,
		basePath,
		rewriteFramesAssetPrefixPath,
		experimentalThirdPartyOriginStackFrames
	}));
	return customDefaultIntegrations;
}
export { browserTracingIntegration, captureRequestError, captureRouterTransitionStart, captureUnderscoreErrorException, init, withServerActionInstrumentation, wrapApiHandlerWithBugTrackVercelCrons, wrapAppGetInitialPropsWithBugTrack, wrapDocumentGetInitialPropsWithBugTrack, wrapErrorGetInitialPropsWithBugTrack, wrapGenerationFunctionWithBugTrack, wrapGetInitialPropsWithBugTrack, wrapGetServerSidePropsWithBugTrack, wrapGetStaticPropsWithBugTrack, wrapMiddlewareWithBugTrack, wrapPageComponentWithBugTrack, wrapRouteHandlerWithBugTrack, wrapServerComponentWithBugTrack };

//# sourceMappingURL=index.js.map