Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
require("../_virtual/_rolldown/runtime.js");
require("../client/index.js");
const require_wrapBugTrackHandleRequest = require("../server/wrapBugTrackHandleRequest.js");
const require_tunnelRoute = require("../server/tunnelRoute.js");
const require_clientRelease = require("../server/clientRelease.js");
const require_createServerInstrumentation = require("../server/createServerInstrumentation.js");
const require_createBugTrackHandleRequestWebStream = require("../server/createBugTrackHandleRequestWebStream.js");
const require_createBugTrackHandleError = require("../server/createBugTrackHandleError.js");
const require_sdk = require("../client/sdk.js");
const require_createClientInstrumentation = require("../client/createClientInstrumentation.js");
const require_tracingIntegration = require("../client/tracingIntegration.js");
const require_bugtrackOnError = require("../client/bugtrackOnError.js");
const require_injectTraceMetaTags = require("../server/injectTraceMetaTags.js");
let _bugtrack_react = require("@bugtrack/react");
exports.ErrorBoundary = _bugtrack_react.ErrorBoundary;
exports.Profiler = _bugtrack_react.Profiler;
exports._INTERNAL_injectClientRelease = require_clientRelease.injectClientRelease;
exports.bugtrackOnError = require_bugtrackOnError.bugtrackOnError;
exports.captureReactException = _bugtrack_react.captureReactException;
exports.createBugTrackClientInstrumentation = require_createClientInstrumentation.createBugTrackClientInstrumentation;
exports.createBugTrackHandleError = require_createBugTrackHandleError.createBugTrackHandleError;
exports.createBugTrackHandleRequest = require_createBugTrackHandleRequestWebStream.createBugTrackHandleRequestWebStream;
exports.createBugTrackServerInstrumentation = require_createServerInstrumentation.createBugTrackServerInstrumentation;
exports.init = require_sdk.init;
exports.injectTraceMetaTags = require_injectTraceMetaTags.injectTraceMetaTags;
exports.isClientInstrumentationApiUsed = require_createClientInstrumentation.isClientInstrumentationApiUsed;
exports.isNavigateHookInvoked = require_createClientInstrumentation.isNavigateHookInvoked;
exports.reactErrorHandler = _bugtrack_react.reactErrorHandler;
exports.reactRouterTracingIntegration = require_tracingIntegration.reactRouterTracingIntegration;
exports.setTunnelBasePath = require_tunnelRoute.setTunnelBasePath;
exports.useProfiler = _bugtrack_react.useProfiler;
exports.withErrorBoundary = _bugtrack_react.withErrorBoundary;
exports.withProfiler = _bugtrack_react.withProfiler;
exports.wrapBugTrackHandleRequest = require_wrapBugTrackHandleRequest.wrapBugTrackHandleRequest;
var _bugtrack_browser = require("@bugtrack/browser");
Object.prototype.hasOwnProperty.call(_bugtrack_browser, "__proto__") && !Object.prototype.hasOwnProperty.call(exports, "__proto__") && Object.defineProperty(exports, "__proto__", {
	enumerable: true,
	value: _bugtrack_browser["__proto__"]
});
Object.keys(_bugtrack_browser).forEach(function(k) {
	if (k !== "default" && !Object.prototype.hasOwnProperty.call(exports, k)) exports[k] = _bugtrack_browser[k];
});
