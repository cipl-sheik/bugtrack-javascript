import { markPrerendersOnTracerProvider } from "./server/prerenderContext.js";
import { NextBugTrackPropagator } from "./server/nextBugTrackPropagator.js";
import { serveTunnelIntegration } from "./server/serveTunnel.js";
import { captureUnderscoreErrorException } from "./common/pages-router-instrumentation/_error.js";
import { startInactiveSpan, startSpan, startSpanManual } from "./common/utils/nextSpan.js";
import { wrapGetStaticPropsWithBugTrack } from "./common/pages-router-instrumentation/wrapGetStaticPropsWithBugTrack.js";
import { wrapGetInitialPropsWithBugTrack } from "./common/pages-router-instrumentation/wrapGetInitialPropsWithBugTrack.js";
import { wrapAppGetInitialPropsWithBugTrack } from "./common/pages-router-instrumentation/wrapAppGetInitialPropsWithBugTrack.js";
import { wrapDocumentGetInitialPropsWithBugTrack } from "./common/pages-router-instrumentation/wrapDocumentGetInitialPropsWithBugTrack.js";
import { wrapErrorGetInitialPropsWithBugTrack } from "./common/pages-router-instrumentation/wrapErrorGetInitialPropsWithBugTrack.js";
import { wrapGetServerSidePropsWithBugTrack } from "./common/pages-router-instrumentation/wrapGetServerSidePropsWithBugTrack.js";
import { wrapServerComponentWithBugTrack } from "./common/wrapServerComponentWithBugTrack.js";
import { wrapRouteHandlerWithBugTrack } from "./common/wrapRouteHandlerWithBugTrack.js";
import { wrapApiHandlerWithBugTrackVercelCrons } from "./common/pages-router-instrumentation/wrapApiHandlerWithBugTrackVercelCrons.js";
import { wrapMiddlewareWithBugTrack } from "./common/wrapMiddlewareWithBugTrack.js";
import { wrapPageComponentWithBugTrack } from "./common/pages-router-instrumentation/wrapPageComponentWithBugTrack.js";
import { wrapGenerationFunctionWithBugTrack } from "./common/wrapGenerationFunctionWithBugTrack.js";
import { withServerActionInstrumentation } from "./common/withServerActionInstrumentation.js";
import { captureRequestError } from "./common/captureRequestError.js";
import { wrapApiHandlerWithBugTrack } from "./common/pages-router-instrumentation/wrapApiHandlerWithBugTrack.js";
import { _INTERNAL_captureOptionsSetByUser } from "@bugtrack/core";
import { bunHttpServerIntegration, fetchIntegration } from "@bugtrack/bun";
import { ErrorBoundary, createReduxEnhancer, init as init$1, pinoIntegration, showReportDialog, vercelAIIntegration, withErrorBoundary } from "./server/index.js";
export * from "@bugtrack/node";
// src/index.bun.ts
/** Inits the BugTrack Next.js SDK on Bun, with the integrations of `@bugtrack/bun` for what Bun does differently. */
function init(options) {
	const userOptions = _INTERNAL_captureOptionsSetByUser(options);
	const userIntegrations = userOptions.integrations;
	return init$1({
		runtime: {
			name: "bun",
			version: process.versions.bun
		},
		...userOptions,
		integrations: (defaults) => {
			const integrations = [
				...defaults.filter((integration) => integration.name !== "NodeFetch"),
				fetchIntegration(),
				bunHttpServerIntegration({ spans: false })
			];
			return typeof userIntegrations === "function" ? userIntegrations(integrations) : [...integrations, ...userIntegrations || []];
		}
	});
}
export { ErrorBoundary, NextBugTrackPropagator, captureRequestError, captureUnderscoreErrorException, createReduxEnhancer, init, markPrerendersOnTracerProvider, pinoIntegration, serveTunnelIntegration, showReportDialog, startInactiveSpan, startSpan, startSpanManual, vercelAIIntegration, withErrorBoundary, withServerActionInstrumentation, wrapApiHandlerWithBugTrack, wrapApiHandlerWithBugTrackVercelCrons, wrapAppGetInitialPropsWithBugTrack, wrapDocumentGetInitialPropsWithBugTrack, wrapErrorGetInitialPropsWithBugTrack, wrapGenerationFunctionWithBugTrack, wrapGetInitialPropsWithBugTrack, wrapGetServerSidePropsWithBugTrack, wrapGetStaticPropsWithBugTrack, wrapMiddlewareWithBugTrack, wrapPageComponentWithBugTrack, wrapRouteHandlerWithBugTrack, wrapServerComponentWithBugTrack };

//# sourceMappingURL=index.bun.js.map