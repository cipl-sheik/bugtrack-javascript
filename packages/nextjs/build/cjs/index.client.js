Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
require("./_virtual/core/_rolldown/runtime.js");
const require__error = require("./common/pages-router-instrumentation/_error.js");
const require_wrapGetStaticPropsWithBugTrack = require("./common/pages-router-instrumentation/wrapGetStaticPropsWithBugTrack.js");
const require_wrapGetInitialPropsWithBugTrack = require("./common/pages-router-instrumentation/wrapGetInitialPropsWithBugTrack.js");
const require_wrapAppGetInitialPropsWithBugTrack = require("./common/pages-router-instrumentation/wrapAppGetInitialPropsWithBugTrack.js");
const require_wrapDocumentGetInitialPropsWithBugTrack = require("./common/pages-router-instrumentation/wrapDocumentGetInitialPropsWithBugTrack.js");
const require_wrapErrorGetInitialPropsWithBugTrack = require("./common/pages-router-instrumentation/wrapErrorGetInitialPropsWithBugTrack.js");
const require_wrapGetServerSidePropsWithBugTrack = require("./common/pages-router-instrumentation/wrapGetServerSidePropsWithBugTrack.js");
const require_wrapServerComponentWithBugTrack = require("./common/wrapServerComponentWithBugTrack.js");
const require_wrapRouteHandlerWithBugTrack = require("./common/wrapRouteHandlerWithBugTrack.js");
const require_wrapApiHandlerWithBugTrackVercelCrons = require("./common/pages-router-instrumentation/wrapApiHandlerWithBugTrackVercelCrons.js");
const require_wrapMiddlewareWithBugTrack = require("./common/wrapMiddlewareWithBugTrack.js");
const require_wrapPageComponentWithBugTrack = require("./common/pages-router-instrumentation/wrapPageComponentWithBugTrack.js");
const require_wrapGenerationFunctionWithBugTrack = require("./common/wrapGenerationFunctionWithBugTrack.js");
const require_withServerActionInstrumentation = require("./common/withServerActionInstrumentation.js");
const require_captureRequestError = require("./common/captureRequestError.js");
const require_appRouterRoutingInstrumentation = require("./client/routing/appRouterRoutingInstrumentation.js");
const require_browserTracingIntegration = require("./client/browserTracingIntegration.js");
const require_index = require("./client/index.js");
exports.browserTracingIntegration = require_browserTracingIntegration.browserTracingIntegration;
exports.captureRequestError = require_captureRequestError.captureRequestError;
exports.captureRouterTransitionStart = require_appRouterRoutingInstrumentation.captureRouterTransitionStart;
exports.captureUnderscoreErrorException = require__error.captureUnderscoreErrorException;
exports.init = require_index.init;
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
var _bugtrack_react = require("@bugtrack/react");
Object.prototype.hasOwnProperty.call(_bugtrack_react, "__proto__") && !Object.prototype.hasOwnProperty.call(exports, "__proto__") && Object.defineProperty(exports, "__proto__", {
	enumerable: true,
	value: _bugtrack_react["__proto__"]
});
Object.keys(_bugtrack_react).forEach(function(k) {
	if (k !== "default" && !Object.prototype.hasOwnProperty.call(exports, k)) exports[k] = _bugtrack_react[k];
});
