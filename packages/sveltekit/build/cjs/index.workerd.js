Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
const require_runtime = require("./_virtual/_rolldown/runtime.js");
let cloudflare_workers = require("cloudflare:workers");
const require_utils = require("./server-common/utils.js");
const require_handleError = require("./server-common/handleError.js");
const require_load = require("./server-common/load.js");
const require_handle = require("./server-common/handle.js");
const require_serverRoute = require("./server-common/serverRoute.js");
const require_cloudflare = require("./worker/cloudflare.js");
const require_index = require("./worker/index.js");
let _bugtrack_cloudflare = require("@bugtrack/cloudflare");
cloudflare_workers = require_runtime.__toESM(cloudflare_workers);
// src/index.workerd.ts
/**
*  Initializes BugTrack SvelteKit Cloudflare SDK
*  This should be before the bugtrackHandle() call.
*
*  In the Node export, this is a stub that does nothing.
*/
function initCloudflareBugTrackHandle(options) {
	require_utils.setCloudflareExecutionContextFallback(() => typeof cloudflare_workers.waitUntil === "function" ? { waitUntil: cloudflare_workers.waitUntil } : void 0);
	return require_cloudflare.initCloudflareBugTrackHandle(options);
}
exports.SDK_VERSION = _bugtrack_cloudflare.SDK_VERSION;
exports.SEMANTIC_ATTRIBUTE_BUGTRACK_OP = _bugtrack_cloudflare.SEMANTIC_ATTRIBUTE_BUGTRACK_OP;
exports.SEMANTIC_ATTRIBUTE_BUGTRACK_ORIGIN = _bugtrack_cloudflare.SEMANTIC_ATTRIBUTE_BUGTRACK_ORIGIN;
exports.SEMANTIC_ATTRIBUTE_BUGTRACK_SAMPLE_RATE = _bugtrack_cloudflare.SEMANTIC_ATTRIBUTE_BUGTRACK_SAMPLE_RATE;
exports.Scope = _bugtrack_cloudflare.Scope;
exports.addBreadcrumb = _bugtrack_cloudflare.addBreadcrumb;
exports.addEventProcessor = _bugtrack_cloudflare.addEventProcessor;
exports.addIntegration = _bugtrack_cloudflare.addIntegration;
exports.bindScopeToEmitter = _bugtrack_cloudflare.bindScopeToEmitter;
exports.bugtrackHandle = require_handle.bugtrackHandle;
exports.captureCheckIn = _bugtrack_cloudflare.captureCheckIn;
exports.captureConsoleIntegration = _bugtrack_cloudflare.captureConsoleIntegration;
exports.captureEvent = _bugtrack_cloudflare.captureEvent;
exports.captureException = _bugtrack_cloudflare.captureException;
exports.captureFeedback = _bugtrack_cloudflare.captureFeedback;
exports.captureMessage = _bugtrack_cloudflare.captureMessage;
exports.close = _bugtrack_cloudflare.close;
exports.consoleLoggingIntegration = _bugtrack_cloudflare.consoleLoggingIntegration;
exports.continueTrace = _bugtrack_cloudflare.continueTrace;
exports.createTransport = _bugtrack_cloudflare.createTransport;
exports.dedupeIntegration = _bugtrack_cloudflare.dedupeIntegration;
exports.extraErrorDataIntegration = _bugtrack_cloudflare.extraErrorDataIntegration;
exports.featureFlagsIntegration = _bugtrack_cloudflare.featureFlagsIntegration;
exports.flush = _bugtrack_cloudflare.flush;
exports.functionToStringIntegration = _bugtrack_cloudflare.functionToStringIntegration;
exports.getActiveSpan = _bugtrack_cloudflare.getActiveSpan;
exports.getClient = _bugtrack_cloudflare.getClient;
exports.getCurrentScope = _bugtrack_cloudflare.getCurrentScope;
exports.getDefaultIntegrations = _bugtrack_cloudflare.getDefaultIntegrations;
exports.getGlobalScope = _bugtrack_cloudflare.getGlobalScope;
exports.getIsolationScope = _bugtrack_cloudflare.getIsolationScope;
exports.getRootSpan = _bugtrack_cloudflare.getRootSpan;
exports.getSpanDescendants = _bugtrack_cloudflare.getSpanDescendants;
exports.getSpanStatusFromHttpCode = _bugtrack_cloudflare.getSpanStatusFromHttpCode;
exports.getTraceData = _bugtrack_cloudflare.getTraceData;
exports.getTraceMetaTags = _bugtrack_cloudflare.getTraceMetaTags;
exports.getTunnelPath = _bugtrack_cloudflare.getTunnelPath;
exports.handleErrorWithBugTrack = require_handleError.handleErrorWithBugTrack;
exports.handleTunnelRequest = _bugtrack_cloudflare.handleTunnelRequest;
exports.handleTunnelRequestIfMatched = _bugtrack_cloudflare.handleTunnelRequestIfMatched;
exports.initCloudflareBugTrackHandle = initCloudflareBugTrackHandle;
exports.instrumentSupabaseClient = _bugtrack_cloudflare.instrumentSupabaseClient;
exports.isEnabled = _bugtrack_cloudflare.isEnabled;
exports.isInitialized = _bugtrack_cloudflare.isInitialized;
exports.isTunnelRequest = _bugtrack_cloudflare.isTunnelRequest;
exports.lastEventId = _bugtrack_cloudflare.lastEventId;
exports.linkedErrorsIntegration = _bugtrack_cloudflare.linkedErrorsIntegration;
exports.logger = _bugtrack_cloudflare.logger;
exports.metrics = _bugtrack_cloudflare.metrics;
exports.requestDataIntegration = _bugtrack_cloudflare.requestDataIntegration;
exports.rewriteFramesIntegration = _bugtrack_cloudflare.rewriteFramesIntegration;
exports.serveTunnelIntegration = _bugtrack_cloudflare.serveTunnelIntegration;
exports.setAttribute = _bugtrack_cloudflare.setAttribute;
exports.setAttributes = _bugtrack_cloudflare.setAttributes;
exports.setContext = _bugtrack_cloudflare.setContext;
exports.setCurrentClient = _bugtrack_cloudflare.setCurrentClient;
exports.setExtra = _bugtrack_cloudflare.setExtra;
exports.setExtras = _bugtrack_cloudflare.setExtras;
exports.setHttpStatus = _bugtrack_cloudflare.setHttpStatus;
exports.setMeasurement = _bugtrack_cloudflare.setMeasurement;
exports.setTag = _bugtrack_cloudflare.setTag;
exports.setTags = _bugtrack_cloudflare.setTags;
exports.setUser = _bugtrack_cloudflare.setUser;
exports.spanToBaggageHeader = _bugtrack_cloudflare.spanToBaggageHeader;
exports.spanToJSON = _bugtrack_cloudflare.spanToJSON;
exports.spanToStaticSpanJSON = _bugtrack_cloudflare.spanToStaticSpanJSON;
exports.spanToTraceHeader = _bugtrack_cloudflare.spanToTraceHeader;
exports.startInactiveSpan = _bugtrack_cloudflare.startInactiveSpan;
exports.startNewTrace = _bugtrack_cloudflare.startNewTrace;
exports.startSpan = _bugtrack_cloudflare.startSpan;
exports.startSpanManual = _bugtrack_cloudflare.startSpanManual;
exports.supabaseIntegration = _bugtrack_cloudflare.supabaseIntegration;
exports.suppressTracing = _bugtrack_cloudflare.suppressTracing;
exports.trackComponent = require_index.trackComponent;
exports.trpcMiddleware = _bugtrack_cloudflare.trpcMiddleware;
exports.vercelAIIntegration = _bugtrack_cloudflare.vercelAIIntegration;
exports.withActiveSpan = _bugtrack_cloudflare.withActiveSpan;
exports.withIsolationScope = _bugtrack_cloudflare.withIsolationScope;
exports.withMonitor = _bugtrack_cloudflare.withMonitor;
exports.withScope = _bugtrack_cloudflare.withScope;
exports.withStaticSpan = _bugtrack_cloudflare.withStaticSpan;
exports.withStreamedSpan = _bugtrack_cloudflare.withStreamedSpan;
exports.wrapLoadWithBugTrack = require_load.wrapLoadWithBugTrack;
exports.wrapServerLoadWithBugTrack = require_load.wrapServerLoadWithBugTrack;
exports.wrapServerRouteWithBugTrack = require_serverRoute.wrapServerRouteWithBugTrack;
exports.zodErrorsIntegration = _bugtrack_cloudflare.zodErrorsIntegration;

//# sourceMappingURL=index.workerd.js.map