let _bugtrack_conventions_attributes = require("@bugtrack/conventions/attributes");
let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_react = require("@bugtrack/react");
// src/client/routing/traceMetaTags.ts
const TRACE_FLAG_SAMPLED = 1;
const TRACE_FLAG_NONE = 0;
function getDocument() {
	return _bugtrack_react.WINDOW.document;
}
const globalWithInjectedValues = _bugtrack_core.GLOBAL_OBJ;
/** Whether the build enabled `cacheComponents`, so a document can resume a prerendered shell. */
function hasCacheComponents() {
	return (process.env._bugtrackCacheComponents ?? globalWithInjectedValues._bugtrackCacheComponents) === "true";
}
function lastMetaContent(document, name) {
	const tags = document.querySelectorAll(`meta[name="${name}"]`);
	return tags[tags.length - 1]?.getAttribute("content") || void 0;
}
/**
* Reads the `bugtrack-trace` and `baggage` meta tags of the document. The server only writes them for
* a render that happened for this request (see `nextBugTrackPropagator.ts`), so whichever tag is
* present may be continued. The last one wins: a document stitched from a shell and a resumed part
* carries the resumed part's tag last.
*/
function readTraceMetaTags() {
	const document = getDocument();
	const bugtrackTrace = document && lastMetaContent(document, "bugtrack-trace");
	return document && bugtrackTrace ? {
		bugtrackTrace,
		baggage: lastMetaContent(document, "baggage")
	} : void 0;
}
/** An entry of the `Server-Timing` header of the document, which a self-hosted server sends the trace in. */
function getServerTimingEntry(name) {
	return (_bugtrack_react.WINDOW.performance?.getEntriesByType?.("navigation")[0])?.serverTiming?.find((entry) => entry.name === name);
}
/**
* Whether the response carried the trace in a `Server-Timing` header. The generic browser tracing
* integration continues it when it starts the pageload, so there is nothing to wait for.
*/
function hasServerTimingTraceContext() {
	return !!getServerTimingEntry("bugtrack-trace");
}
/**
* Whether a `bugtrack-trace` meta tag can still arrive: the app has `cacheComponents` enabled, so a
* document can resume a prerendered shell and get its tag with the resumed part, and the document is
* still streaming. Without `cacheComponents` a tag is either in `<head>` from the start or never comes.
*/
function canObserveTraceMetaTag() {
	return hasCacheComponents() && getDocument()?.readyState === "loading" && typeof MutationObserver !== "undefined";
}
/**
* Whether the pageload should hold its start for a `bugtrack-trace` meta tag: one can still arrive, and
* nothing else already carries the trace. With a `Server-Timing` header the pageload continues the
* trace at once, and a tag can only still settle how the server rendered the page.
*/
function canWaitForTraceMetaTag() {
	return canObserveTraceMetaTag() && !hasServerTimingTraceContext();
}
/**
* Waits for a `bugtrack-trace` meta tag to show up while the document is still streaming. The resumed
* part of a Cache Components page arrives after the SDK started whenever the dynamic hole takes
* longer than loading the SDK, which is the common case.
*
* Calls `onTag` once with the tag, or `onGiveUp` once when the document finished parsing without
* one, `timeoutMs` passed, or `giveUp()` was called, whichever comes first. Settles with `onGiveUp`
* right away when no tag can arrive anymore.
*/
function waitForTraceMetaTag(onTag, onGiveUp, timeoutMs) {
	const document = getDocument();
	if (!document || !canObserveTraceMetaTag()) {
		onGiveUp();
		return { giveUp: () => void 0 };
	}
	let settled = false;
	const settle = (callback) => {
		if (settled) return;
		settled = true;
		clearTimeout(timeout);
		observer.disconnect();
		document.removeEventListener("DOMContentLoaded", onDocumentParsed);
		callback();
	};
	const checkForTag = () => {
		const values = readTraceMetaTags();
		if (values) settle(() => onTag(values));
		return !!values;
	};
	const onDocumentParsed = () => {
		if (!checkForTag()) settle(onGiveUp);
	};
	const observer = new MutationObserver(checkForTag);
	const timeout = timeoutMs === void 0 ? void 0 : setTimeout(() => settle(onGiveUp), timeoutMs);
	observer.observe(document.documentElement, {
		childList: true,
		subtree: true
	});
	document.addEventListener("DOMContentLoaded", onDocumentParsed);
	return { giveUp: () => settle(onGiveUp) };
}
/**
* Adds a span link to the span described by a `bugtrack-trace` value. Used when the tag arrives after
* the pageload span exists, which can only link the server request, not continue it.
*/
function addTraceMetaTagLink(span, { bugtrackTrace }) {
	const traceparent = (0, _bugtrack_core.extractTraceparentData)(bugtrackTrace);
	if (!traceparent?.traceId || !traceparent.parentSpanId) return;
	span.addLink({
		context: {
			traceId: traceparent.traceId,
			spanId: traceparent.parentSpanId,
			traceFlags: traceparent.parentSampled ? TRACE_FLAG_SAMPLED : TRACE_FLAG_NONE
		},
		attributes: { [_bugtrack_conventions_attributes.BUGTRACK_LINK_TYPE]: "server_request" }
	});
}
/**
* Watches for a `bugtrack-trace` meta tag that arrives after the pageload span started, which can no
* longer be continued. It still settles how the server rendered a document with a
* `bugtrack-cache-origin` tag, and links the server request unless a `Server-Timing` header already
* connected the pageload to it. Stops watching when the span ends: a dynamic part that outlasts the
* pageload leaves the type unset.
*/
function observeLateTraceMetaTag(client, span) {
	const document = getDocument();
	if (!document || !canObserveTraceMetaTag()) return;
	const hasCacheOrigin = !!document.querySelector(`meta[name="${_bugtrack_core._INTERNAL_CACHE_ORIGIN_META_TAG_NAME}"]`);
	const isConnected = hasServerTimingTraceContext();
	let stopListening;
	const settle = (type) => {
		stopListening?.();
		if (hasCacheOrigin && span.isRecording()) span.setAttribute(_bugtrack_conventions_attributes.PAGE_SERVER_RENDERING_TYPE, type);
	};
	const wait = waitForTraceMetaTag((values) => {
		if (!isConnected && span.isRecording()) addTraceMetaTagLink(span, values);
		settle("partially_static");
	}, () => settle("static"));
	stopListening = client.on("spanEnd", (endedSpan) => {
		if (endedSpan === span) wait.giveUp();
	});
}
/**
* How the server rendered a document with a `bugtrack-cache-origin` tag. With trace meta tags of this
* request, only the shell was reused. Unset while a resumed part can still bring those tags.
*/
function getServerRenderingType(traceMetaTags) {
	if (traceMetaTags) return "partially_static";
	return canObserveTraceMetaTag() ? void 0 : "static";
}
exports.addTraceMetaTagLink = addTraceMetaTagLink;
exports.canWaitForTraceMetaTag = canWaitForTraceMetaTag;
exports.getServerRenderingType = getServerRenderingType;
exports.getServerTimingEntry = getServerTimingEntry;
exports.hasServerTimingTraceContext = hasServerTimingTraceContext;
exports.observeLateTraceMetaTag = observeLateTraceMetaTag;
exports.readTraceMetaTags = readTraceMetaTags;
exports.waitForTraceMetaTag = waitForTraceMetaTag;

//# sourceMappingURL=traceMetaTags.js.map