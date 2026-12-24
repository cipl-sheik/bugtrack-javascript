export { handleErrorWithBugTrack } from '../server-common/handleError';
export { wrapLoadWithBugTrack, wrapServerLoadWithBugTrack } from '../server-common/load';
export { bugtrackHandle } from '../server-common/handle';
export { initCloudflareBugTrackHandle } from './cloudflare';
export { wrapServerRouteWithBugTrack } from '../server-common/serverRoute';
export { addBreadcrumb, addEventProcessor, addIntegration, captureCheckIn, captureConsoleIntegration, captureEvent, captureException, captureFeedback, captureMessage, close, consoleLoggingIntegration, continueTrace, createTransport, dedupeIntegration, extraErrorDataIntegration, flush, functionToStringIntegration, getActiveSpan, getClient, getCurrentScope, getDefaultIntegrations, getGlobalScope, getIsolationScope, getRootSpan, getSpanDescendants, getSpanStatusFromHttpCode, getTraceData, getTraceMetaTags, isInitialized, isEnabled, lastEventId, linkedErrorsIntegration, logger, metrics, requestDataIntegration, rewriteFramesIntegration, Scope, SDK_VERSION, SEMANTIC_ATTRIBUTE_BUGTRACK_OP, SEMANTIC_ATTRIBUTE_BUGTRACK_ORIGIN, SEMANTIC_ATTRIBUTE_BUGTRACK_SAMPLE_RATE, setContext, setCurrentClient, setExtra, setExtras, setHttpStatus, setMeasurement, setTag, setTags, setAttribute, setAttributes, setUser, spanToBaggageHeader, spanToStaticSpanJSON, spanToJSON, spanToTraceHeader, startInactiveSpan, startNewTrace, bindScopeToEmitter, suppressTracing, startSpan, startSpanManual, trpcMiddleware, serveTunnelIntegration, getTunnelPath, handleTunnelRequest, handleTunnelRequestIfMatched, isTunnelRequest, withActiveSpan, withIsolationScope, withMonitor, withScope, withStaticSpan, withStreamedSpan, supabaseIntegration, instrumentSupabaseClient, zodErrorsIntegration, featureFlagsIntegration, vercelAIIntegration, type FeatureFlagsIntegration, } from '@bugtrack/cloudflare';
/**
 * Tracks the Svelte component's initialization and mounting operation as well as
 * updates and records them as spans. These spans are only recorded on the client-side.
 * Sever-side, during SSR, this function will not record any spans.
 */
export declare function trackComponent(_options?: unknown): void;
//# sourceMappingURL=index.d.ts.map