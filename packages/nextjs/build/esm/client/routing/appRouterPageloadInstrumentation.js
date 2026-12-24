import { BUGTRACK_OP, BUGTRACK_ORIGIN, BUGTRACK_SEGMENT_NAME_SOURCE, URL_FULL, URL_PATH, URL_TEMPLATE } from "@bugtrack/conventions/attributes";
import { PAGELOAD } from "@bugtrack/conventions/op";
import { PAGELOAD_SPAN_NAME_FALLBACK, filterCollectedUrl, getCurrentScope, hasSpanStreamingEnabled } from "@bugtrack/core";
import { _INTERNAL_withCacheOrigin } from "@bugtrack/core/browser";
import { WINDOW, resolveCurrentRoute, startBrowserTracingPageLoadSpan } from "@bugtrack/react";
import { stripTrailingSlash } from "../../common/utils/parameterization.js";
import { canWaitForTraceMetaTag, getServerRenderingType, observeLateTraceMetaTag, readTraceMetaTags, waitForTraceMetaTag } from "./traceMetaTags.js";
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
	const span = startBrowserTracingPageLoadSpan(client, _INTERNAL_withCacheOrigin(spanOptions, getServerRenderingType(traceMetaTags)), traceMetaTags);
	const scope = getCurrentScope();
	const { normalizedRequest } = scope.getScopeData().sdkProcessingMetadata;
	if (normalizedRequest) scope.setSDKProcessingMetadata({ normalizedRequest: {
		...normalizedRequest,
		url: documentUrl
	} });
	if (span && !traceMetaTags) observeLateTraceMetaTag(client, span);
	return span;
}
/** Instruments the Next.js app router for pageloads. */
function appRouterInstrumentPageLoad(client) {
	const documentUrl = filterCollectedUrl(WINDOW.location.href, client);
	const pathname = stripTrailingSlash(WINDOW.location.pathname);
	const parameterizedPathname = resolveCurrentRoute(client);
	const spanOptions = {
		name: parameterizedPathname ?? (hasSpanStreamingEnabled(client) ? PAGELOAD_SPAN_NAME_FALLBACK : pathname),
		attributes: {
			[BUGTRACK_OP]: PAGELOAD,
			[BUGTRACK_ORIGIN]: "auto.pageload.nextjs.app_router_instrumentation",
			[BUGTRACK_SEGMENT_NAME_SOURCE]: parameterizedPathname ? "route" : "url",
			[URL_PATH]: WINDOW.location.pathname,
			[URL_FULL]: documentUrl,
			[URL_TEMPLATE]: parameterizedPathname
		}
	};
	const traceMetaTags = readTraceMetaTags();
	if (traceMetaTags || !canWaitForTraceMetaTag()) {
		startPageloadSpan(client, spanOptions, documentUrl, traceMetaTags);
		return;
	}
	pendingPageloadWait = waitForTraceMetaTag((values) => {
		pendingPageloadWait = void 0;
		startPageloadSpan(client, spanOptions, documentUrl, values);
	}, () => {
		pendingPageloadWait = void 0;
		startPageloadSpan(client, spanOptions, documentUrl);
	}, PAGELOAD_TRACE_META_TAG_TIMEOUT_MS);
}
export { appRouterInstrumentPageLoad, settlePendingPageloadWait };

//# sourceMappingURL=appRouterPageloadInstrumentation.js.map