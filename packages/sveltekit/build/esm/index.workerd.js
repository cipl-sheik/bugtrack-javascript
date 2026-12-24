import * as cloudflareWorkers from "cloudflare:workers";
import { setCloudflareExecutionContextFallback } from "./server-common/utils.js";
import { handleErrorWithBugTrack } from "./server-common/handleError.js";
import { wrapLoadWithBugTrack, wrapServerLoadWithBugTrack } from "./server-common/load.js";
import { bugtrackHandle } from "./server-common/handle.js";
import { wrapServerRouteWithBugTrack } from "./server-common/serverRoute.js";
import { initCloudflareBugTrackHandle as initCloudflareBugTrackHandle$1 } from "./worker/cloudflare.js";
import { SDK_VERSION, SEMANTIC_ATTRIBUTE_BUGTRACK_OP, SEMANTIC_ATTRIBUTE_BUGTRACK_ORIGIN, SEMANTIC_ATTRIBUTE_BUGTRACK_SAMPLE_RATE, Scope, addBreadcrumb, addEventProcessor, addIntegration, bindScopeToEmitter, captureCheckIn, captureConsoleIntegration, captureEvent, captureException, captureFeedback, captureMessage, close, consoleLoggingIntegration, continueTrace, createTransport, dedupeIntegration, extraErrorDataIntegration, featureFlagsIntegration, flush, functionToStringIntegration, getActiveSpan, getClient, getCurrentScope, getDefaultIntegrations, getGlobalScope, getIsolationScope, getRootSpan, getSpanDescendants, getSpanStatusFromHttpCode, getTraceData, getTraceMetaTags, getTunnelPath, handleTunnelRequest, handleTunnelRequestIfMatched, instrumentSupabaseClient, isEnabled, isInitialized, isTunnelRequest, lastEventId, linkedErrorsIntegration, logger, metrics, requestDataIntegration, rewriteFramesIntegration, serveTunnelIntegration, setAttribute, setAttributes, setContext, setCurrentClient, setExtra, setExtras, setHttpStatus, setMeasurement, setTag, setTags, setUser, spanToBaggageHeader, spanToJSON, spanToStaticSpanJSON, spanToTraceHeader, startInactiveSpan, startNewTrace, startSpan, startSpanManual, supabaseIntegration, suppressTracing, trackComponent, trpcMiddleware, vercelAIIntegration, withActiveSpan, withIsolationScope, withMonitor, withScope, withStaticSpan, withStreamedSpan, zodErrorsIntegration } from "./worker/index.js";
// src/index.workerd.ts
/**
*  Initializes BugTrack SvelteKit Cloudflare SDK
*  This should be before the bugtrackHandle() call.
*
*  In the Node export, this is a stub that does nothing.
*/
function initCloudflareBugTrackHandle(options) {
	setCloudflareExecutionContextFallback(() => typeof cloudflareWorkers.waitUntil === "function" ? { waitUntil: cloudflareWorkers.waitUntil } : void 0);
	return initCloudflareBugTrackHandle$1(options);
}
export { SDK_VERSION, SEMANTIC_ATTRIBUTE_BUGTRACK_OP, SEMANTIC_ATTRIBUTE_BUGTRACK_ORIGIN, SEMANTIC_ATTRIBUTE_BUGTRACK_SAMPLE_RATE, Scope, addBreadcrumb, addEventProcessor, addIntegration, bindScopeToEmitter, bugtrackHandle, captureCheckIn, captureConsoleIntegration, captureEvent, captureException, captureFeedback, captureMessage, close, consoleLoggingIntegration, continueTrace, createTransport, dedupeIntegration, extraErrorDataIntegration, featureFlagsIntegration, flush, functionToStringIntegration, getActiveSpan, getClient, getCurrentScope, getDefaultIntegrations, getGlobalScope, getIsolationScope, getRootSpan, getSpanDescendants, getSpanStatusFromHttpCode, getTraceData, getTraceMetaTags, getTunnelPath, handleErrorWithBugTrack, handleTunnelRequest, handleTunnelRequestIfMatched, initCloudflareBugTrackHandle, instrumentSupabaseClient, isEnabled, isInitialized, isTunnelRequest, lastEventId, linkedErrorsIntegration, logger, metrics, requestDataIntegration, rewriteFramesIntegration, serveTunnelIntegration, setAttribute, setAttributes, setContext, setCurrentClient, setExtra, setExtras, setHttpStatus, setMeasurement, setTag, setTags, setUser, spanToBaggageHeader, spanToJSON, spanToStaticSpanJSON, spanToTraceHeader, startInactiveSpan, startNewTrace, startSpan, startSpanManual, supabaseIntegration, suppressTracing, trackComponent, trpcMiddleware, vercelAIIntegration, withActiveSpan, withIsolationScope, withMonitor, withScope, withStaticSpan, withStreamedSpan, wrapLoadWithBugTrack, wrapServerLoadWithBugTrack, wrapServerRouteWithBugTrack, zodErrorsIntegration };

//# sourceMappingURL=index.workerd.js.map