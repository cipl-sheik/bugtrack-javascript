let _bugtrack_conventions_attributes = require("@bugtrack/conventions/attributes");
let _bugtrack_conventions_op = require("@bugtrack/conventions/op");
let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_core_browser = require("@bugtrack/core/browser");
let _bugtrack_react = require("@bugtrack/react");
const require_parameterization = require("../../common/utils/parameterization.js");
const require_traceMetaTags = require("./traceMetaTags.js");
// src/client/routing/appRouterPageloadInstrumentation.ts
/**
* How long the pageload start may wait for the resumed part of a Cache Components document. The wait
* normally ends with `DOMContentLoaded`; the cap only matters for a response the server keeps open.
*/
const PAGELOAD_TRACE_META_TAG_TIMEOUT_MS = 1e4;
let pendingPageloadWait;
/**
* Starts a pageload that is still waiting for its trace meta tag with a fresh trace. Called when a
* navigation starts, before the navigation span is created, so the navigation ends the pageload like
* any pageload it interrupts, and the pageload is still recorded.
*/
function settlePendingPageloadWait() {
	pendingPageloadWait?.giveUp();
}
/**
* Starts the pageload span with the request data of the document. The span may start after a
* navigation already changed the location, so the browser SDK would otherwise read the new one.
*/
function startPageloadSpan(client, spanOptions, documentUrl, traceMetaTags) {
	const span = (0, _bugtrack_react.startBrowserTracingPageLoadSpan)(client, (0, _bugtrack_core_browser._INTERNAL_withCacheOrigin)(spanOptions, require_traceMetaTags.getServerRenderingType(traceMetaTags)), traceMetaTags);
	const scope = (0, _bugtrack_core.getCurrentScope)();
	const { normalizedRequest } = scope.getScopeData().sdkProcessingMetadata;
	if (normalizedRequest) scope.setSDKProcessingMetadata({ normalizedRequest: {
		...normalizedRequest,
		url: documentUrl
	} });
	if (span && !traceMetaTags) require_traceMetaTags.observeLateTraceMetaTag(client, span);
	return span;
}
/** Instruments the Next.js app router for pageloads. */
function appRouterInstrumentPageLoad(client) {
	const documentUrl = (0, _bugtrack_core.filterCollectedUrl)(_bugtrack_react.WINDOW.location.href, client);
	const pathname = require_parameterization.stripTrailingSlash(_bugtrack_react.WINDOW.location.pathname);
	const parameterizedPathname = (0, _bugtrack_react.resolveCurrentRoute)(client);
	const spanOptions = {
		name: parameterizedPathname ?? ((0, _bugtrack_core.hasSpanStreamingEnabled)(client) ? _bugtrack_core.PAGELOAD_SPAN_NAME_FALLBACK : pathname),
		attributes: {
			[_bugtrack_conventions_attributes.BUGTRACK_OP]: _bugtrack_conventions_op.PAGELOAD,
			[_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: "auto.pageload.nextjs.app_router_instrumentation",
			[_bugtrack_conventions_attributes.BUGTRACK_SEGMENT_NAME_SOURCE]: parameterizedPathname ? "route" : "url",
			[_bugtrack_conventions_attributes.URL_PATH]: _bugtrack_react.WINDOW.location.pathname,
			[_bugtrack_conventions_attributes.URL_FULL]: documentUrl,
			[_bugtrack_conventions_attributes.URL_TEMPLATE]: parameterizedPathname
		}
	};
	const traceMetaTags = require_traceMetaTags.readTraceMetaTags();
	if (traceMetaTags || !require_traceMetaTags.canWaitForTraceMetaTag()) {
		startPageloadSpan(client, spanOptions, documentUrl, traceMetaTags);
		return;
	}
	pendingPageloadWait = require_traceMetaTags.waitForTraceMetaTag((values) => {
		pendingPageloadWait = void 0;
		startPageloadSpan(client, spanOptions, documentUrl, values);
	}, () => {
		pendingPageloadWait = void 0;
		startPageloadSpan(client, spanOptions, documentUrl);
	}, PAGELOAD_TRACE_META_TAG_TIMEOUT_MS);
}
exports.appRouterInstrumentPageLoad = appRouterInstrumentPageLoad;
exports.settlePendingPageloadWait = settlePendingPageloadWait;

//# sourceMappingURL=appRouterPageloadInstrumentation.js.map