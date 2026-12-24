Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
require("./_virtual/core/_rolldown/runtime.js");
const require_prerenderContext = require("./server/prerenderContext.js");
const require_nextBugTrackPropagator = require("./server/nextBugTrackPropagator.js");
const require_serveTunnel = require("./server/serveTunnel.js");
const require__error = require("./common/pages-router-instrumentation/_error.js");
const require_nextSpan = require("./common/utils/nextSpan.js");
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
const require_wrapApiHandlerWithBugTrack = require("./common/pages-router-instrumentation/wrapApiHandlerWithBugTrack.js");
let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_bun = require("@bugtrack/bun");
const require_index = require("./server/index.js");
let _bugtrack_node = require("@bugtrack/node");
// src/index.bun.ts
/** Inits the BugTrack Next.js SDK on Bun, with the integrations of `@bugtrack/bun` for what Bun does differently. */
function init(options) {
	const userOptions = (0, _bugtrack_core._INTERNAL_captureOptionsSetByUser)(options);
	const userIntegrations = userOptions.integrations;
	return require_index.init({
		runtime: {
			name: "bun",
			version: process.versions.bun
		},
		...userOptions,
		integrations: (defaults) => {
			const integrations = [
				...defaults.filter((integration) => integration.name !== "NodeFetch"),
				(0, _bugtrack_bun.fetchIntegration)(),
				(0, _bugtrack_bun.bunHttpServerIntegration)({ spans: false })
			];
			return typeof userIntegrations === "function" ? userIntegrations(integrations) : [...integrations, ...userIntegrations || []];
		}
	});
}
exports.ErrorBoundary = require_index.ErrorBoundary;
exports.NextBugTrackPropagator = require_nextBugTrackPropagator.NextBugTrackPropagator;
exports.captureRequestError = require_captureRequestError.captureRequestError;
exports.captureUnderscoreErrorException = require__error.captureUnderscoreErrorException;
exports.createReduxEnhancer = require_index.createReduxEnhancer;
exports.init = init;
exports.markPrerendersOnTracerProvider = require_prerenderContext.markPrerendersOnTracerProvider;
exports.pinoIntegration = _bugtrack_node.pinoIntegration;
exports.serveTunnelIntegration = require_serveTunnel.serveTunnelIntegration;
exports.showReportDialog = require_index.showReportDialog;
exports.startInactiveSpan = require_nextSpan.startInactiveSpan;
exports.startSpan = require_nextSpan.startSpan;
exports.startSpanManual = require_nextSpan.startSpanManual;
exports.vercelAIIntegration = _bugtrack_node.vercelAIIntegration;
exports.withErrorBoundary = require_index.withErrorBoundary;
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

//# sourceMappingURL=index.bun.js.map