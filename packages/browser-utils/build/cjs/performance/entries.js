let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_conventions_attributes = require("@bugtrack/conventions/attributes");
let _bugtrack_conventions_op = require("@bugtrack/conventions/op");
const require_performanceObserver = require("../instrumentation/performanceObserver.js");
const require_types = require("../types.js");
const require_resourceTiming = require("./resourceTiming.js");
const require_utils = require("./utils.js");
// src/performance/entries.ts
const MAX_INT_AS_BYTES = 0x7fffffff;
let _performanceCursor = 0;
let _resourceCursor = 0;
/**
* Start tracking long tasks.
*/
function startTrackingLongTasks() {
	require_performanceObserver.addPerformanceInstrumentationHandler("longtask", ({ entries }) => {
		const parent = (0, _bugtrack_core.getActiveSpan)();
		if (!parent) return;
		const { attributes: parentAttributes, start_timestamp: parentStartTimestamp } = (0, _bugtrack_core.spanToJSON)(parent);
		for (const entry of entries) {
			const startTime = (0, _bugtrack_core._INTERNAL_performanceTimeToSeconds)(entry.startTime);
			if (!startTime) continue;
			const duration = require_utils.msToSec(entry.duration);
			if (parentAttributes[_bugtrack_conventions_attributes.BUGTRACK_OP] === "navigation" && parentStartTimestamp && startTime < parentStartTimestamp) continue;
			require_utils.startAndEndSpan(parent, startTime, startTime + duration, {
				name: _bugtrack_core.UI_LONG_TASK_SPAN_NAME_FALLBACK,
				op: _bugtrack_conventions_op.UI_LONG_TASK,
				attributes: { [_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: "auto.ui.browser.metrics" }
			});
		}
	});
}
/**
* Start tracking long animation frames.
*/
function startTrackingLongAnimationFrames() {
	new PerformanceObserver((list) => {
		const parent = (0, _bugtrack_core.getActiveSpan)();
		if (!parent) return;
		for (const entry of list.getEntries()) {
			const startTime = (0, _bugtrack_core._INTERNAL_performanceTimeToSeconds)(entry.startTime);
			if (!startTime || !entry.scripts[0]) continue;
			const { start_timestamp: parentStartTimestamp, attributes: { [_bugtrack_conventions_attributes.BUGTRACK_OP]: parentOp } } = (0, _bugtrack_core.spanToJSON)(parent);
			if (parentOp === "navigation" && parentStartTimestamp && startTime < parentStartTimestamp) continue;
			const duration = require_utils.msToSec(entry.duration);
			const attributes = { [_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: "auto.ui.browser.metrics" };
			const { invoker, invokerType, sourceURL, sourceFunctionName, sourceCharPosition } = entry.scripts.reduce((longest, script) => script.duration > longest.duration ? script : longest);
			attributes[_bugtrack_conventions_attributes.BROWSER_SCRIPT_INVOKER] = invoker;
			attributes[_bugtrack_conventions_attributes.BROWSER_SCRIPT_INVOKER_TYPE] = invokerType;
			if (sourceURL) attributes[_bugtrack_conventions_attributes.CODE_FILE_PATH] = sourceURL;
			if (sourceFunctionName) attributes[_bugtrack_conventions_attributes.CODE_FUNCTION_NAME] = sourceFunctionName;
			if (sourceCharPosition !== -1) attributes[_bugtrack_conventions_attributes.BROWSER_SCRIPT_SOURCE_CHAR_POSITION] = sourceCharPosition;
			require_utils.startAndEndSpan(parent, startTime, startTime + duration, {
				name: _bugtrack_core.UI_LONG_TASK_SPAN_NAME_FALLBACK,
				op: _bugtrack_conventions_op.UI_LONG_ANIMATION_FRAME,
				attributes
			});
		}
	}).observe({
		type: "long-animation-frame",
		buffered: true
	});
}
/** Add performance related spans to a transaction */
function addPerformanceEntries(span, options) {
	const { spanStreamingEnabled } = options;
	const cursor = forEachPerformanceEntry(span, _performanceCursor, (entry, startTimestamp, duration) => {
		switch (entry.entryType) {
			case "navigation":
				_addNavigationSpans(span, entry, spanStreamingEnabled);
				break;
			case "paint": _addPaintSpan(span, entry, startTimestamp, duration);
		}
	});
	if (cursor === void 0) return;
	_performanceCursor = cursor;
	_trackNavigator(span, spanStreamingEnabled);
}
/**
* Add `resource.*` spans to a pageload or navigation span.
*/
function addResourceSpans(span, options) {
	const { spanStreamingEnabled, ignoreResourceSpans } = options;
	const cursor = forEachPerformanceEntry(span, _resourceCursor, (entry, startTimestamp, duration) => {
		if (entry.entryType === "resource") _addResourceSpans(span, entry, entry.name, startTimestamp, duration, ignoreResourceSpans, spanStreamingEnabled);
	});
	if (cursor !== void 0) _resourceCursor = cursor;
}
/**
* Calls `callback` for each performance entry recorded since `cursor` that belongs to `span`, and returns
* the new cursor, or `undefined` when the performance API is not available.
*/
function forEachPerformanceEntry(span, cursor, callback) {
	const performance = require_utils.getBrowserPerformanceAPI();
	if (!performance?.getEntries) return;
	const performanceEntries = performance.getEntries();
	const { attributes, start_timestamp: transactionStartTime } = (0, _bugtrack_core.spanToJSON)(span);
	performanceEntries.slice(cursor).forEach((entry) => {
		const startTimestamp = (0, _bugtrack_core._INTERNAL_performanceTimeToSeconds)(entry.startTime);
		if (!startTimestamp) return;
		const duration = require_utils.msToSec(Math.max(0, entry.duration));
		if (attributes[_bugtrack_conventions_attributes.BUGTRACK_OP] === "navigation" && transactionStartTime && startTimestamp < transactionStartTime) return;
		callback(entry, startTimestamp, duration);
	});
	return Math.max(performanceEntries.length - 1, 0);
}
/**
* Create a span for a browser paint performance entry.
* Exported only for tests.
*/
function _addPaintSpan(span, entry, startTimestamp, duration) {
	require_utils.startAndEndSpan(span, startTimestamp, startTimestamp + duration, {
		name: entry.name,
		attributes: {
			[_bugtrack_conventions_attributes.BUGTRACK_OP]: _bugtrack_conventions_op.BROWSER_PAINT,
			[_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: "auto.resource.browser.metrics",
			[_bugtrack_conventions_attributes.BROWSER_PAINT_TYPE]: entry.name
		}
	});
}
/**
* Instrument navigation entries
* exported only for tests
*/
function _addNavigationSpans(span, entry, spanStreamingEnabled) {
	_addPerformanceNavigationTiming(span, entry, "unloadEvent", spanStreamingEnabled);
	_addPerformanceNavigationTiming(span, entry, "redirect", spanStreamingEnabled);
	_addPerformanceNavigationTiming(span, entry, "domContentLoadedEvent", spanStreamingEnabled);
	_addPerformanceNavigationTiming(span, entry, "loadEvent", spanStreamingEnabled);
	_addPerformanceNavigationTiming(span, entry, "connect", spanStreamingEnabled);
	_addPerformanceNavigationTiming(span, entry, "secureConnection", spanStreamingEnabled);
	_addPerformanceNavigationTiming(span, entry, "fetch", spanStreamingEnabled);
	_addPerformanceNavigationTiming(span, entry, "domainLookup", spanStreamingEnabled);
	_addRequest(span, entry, spanStreamingEnabled);
}
/**
* Navigations can happen long after page load, after the time origin was corrected for drift. We use the origin from
* the entry's start for all its timings, so its duration stays correct.
*/
function _navigationTimeToSeconds(entry, time) {
	return (0, _bugtrack_core._INTERNAL_performanceTimeToSeconds)(time, entry.startTime);
}
const NAVIGATION_TIMING_SPAN_OPS = {
	secureConnection: _bugtrack_conventions_op.BROWSER_TLS_SSL,
	fetch: _bugtrack_conventions_op.BROWSER_CACHE,
	domainLookup: _bugtrack_conventions_op.BROWSER_DNS,
	unloadEvent: _bugtrack_conventions_op.BROWSER_UNLOAD_EVENT,
	redirect: _bugtrack_conventions_op.BROWSER_REDIRECT,
	connect: _bugtrack_conventions_op.BROWSER_CONNECT,
	domContentLoadedEvent: _bugtrack_conventions_op.BROWSER_DOM_CONTENT_LOADED_EVENT,
	loadEvent: _bugtrack_conventions_op.BROWSER_LOAD_EVENT
};
/** Create performance navigation related spans */
function _addPerformanceNavigationTiming(span, entry, event, spanStreamingEnabled) {
	const end = entry[_getEndPropertyNameForNavigationTiming(event)];
	const start = entry[`${event}Start`];
	if (!start || !end) return;
	const op = NAVIGATION_TIMING_SPAN_OPS[event];
	const filteredUrl = (0, _bugtrack_core.filterCollectedUrl)(entry.name);
	require_utils.startAndEndSpan(span, _navigationTimeToSeconds(entry, start), _navigationTimeToSeconds(entry, end), {
		name: spanStreamingEnabled ? _bugtrack_core.BROWSER_NAVIGATION_TIMING_SPAN_NAMES[op] : filteredUrl,
		attributes: {
			[_bugtrack_conventions_attributes.BUGTRACK_OP]: op,
			[_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: "auto.ui.browser.metrics",
			[_bugtrack_conventions_attributes.URL_FULL]: filteredUrl,
			...event === "redirect" && entry.redirectCount != null ? { "http.redirect_count": entry.redirectCount } : {}
		}
	});
}
function _getEndPropertyNameForNavigationTiming(event) {
	if (event === "secureConnection") return "connectEnd";
	if (event === "fetch") return "domainLookupStart";
	return `${event}End`;
}
/** Create request and response related spans */
function _addRequest(span, entry, spanStreamingEnabled) {
	const requestStartTimestamp = _navigationTimeToSeconds(entry, entry.requestStart);
	const responseEndTimestamp = _navigationTimeToSeconds(entry, entry.responseEnd);
	const responseStartTimestamp = _navigationTimeToSeconds(entry, entry.responseStart);
	if (entry.responseEnd) {
		const filteredUrl = (0, _bugtrack_core.filterCollectedUrl)(entry.name);
		require_utils.startAndEndSpan(span, requestStartTimestamp, responseEndTimestamp, {
			name: spanStreamingEnabled ? _bugtrack_core.BROWSER_NAVIGATION_TIMING_SPAN_NAMES[_bugtrack_conventions_op.BROWSER_REQUEST] : filteredUrl,
			attributes: {
				[_bugtrack_conventions_attributes.BUGTRACK_OP]: _bugtrack_conventions_op.BROWSER_REQUEST,
				[_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: "auto.ui.browser.metrics",
				[_bugtrack_conventions_attributes.URL_FULL]: filteredUrl
			}
		});
		require_utils.startAndEndSpan(span, responseStartTimestamp, responseEndTimestamp, {
			name: spanStreamingEnabled ? _bugtrack_core.BROWSER_NAVIGATION_TIMING_SPAN_NAMES[_bugtrack_conventions_op.BROWSER_RESPONSE] : filteredUrl,
			attributes: {
				[_bugtrack_conventions_attributes.BUGTRACK_OP]: _bugtrack_conventions_op.BROWSER_RESPONSE,
				[_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: "auto.ui.browser.metrics",
				[_bugtrack_conventions_attributes.URL_FULL]: filteredUrl
			}
		});
	}
}
/**
* Create resource-related spans.
* Exported only for tests.
*/
function _addResourceSpans(span, entry, resourceUrl, startTimestamp, duration, ignoredResourceSpanOps, spanStreamingEnabled) {
	if (entry.initiatorType === "xmlhttprequest" || entry.initiatorType === "fetch") return;
	const op = entry.initiatorType ? `resource.${entry.initiatorType}` : _bugtrack_conventions_op.RESOURCE_OTHER;
	if (ignoredResourceSpanOps?.includes(op)) return;
	const attributes = { [_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: "auto.resource.browser.metrics" };
	let parsedUrl;
	try {
		parsedUrl = new URL(resourceUrl);
	} catch {}
	const domain = parsedUrl?.hostname || void 0;
	if (parsedUrl) attributes[_bugtrack_conventions_attributes.URL_SCHEME] = parsedUrl.protocol.replace(/:$/, "");
	if (parsedUrl?.host) attributes[_bugtrack_conventions_attributes.SERVER_ADDRESS] = parsedUrl.host;
	if (domain) attributes[_bugtrack_conventions_attributes.URL_DOMAIN] = domain;
	attributes[_bugtrack_conventions_attributes.HTTP_REQUEST_SAME_ORIGIN] = resourceUrl.includes(require_types.WINDOW.location.origin);
	const filteredUrl = (0, _bugtrack_core.filterCollectedUrl)(resourceUrl);
	attributes[_bugtrack_conventions_attributes.URL_FULL] = filteredUrl;
	_setResourceRequestAttributes(entry, attributes, [
		["responseStatus", _bugtrack_conventions_attributes.HTTP_RESPONSE_STATUS_CODE],
		["transferSize", _bugtrack_conventions_attributes.HTTP_RESPONSE_SIZE],
		["encodedBodySize", _bugtrack_conventions_attributes.HTTP_RESPONSE_BODY_SIZE],
		["decodedBodySize", _bugtrack_conventions_attributes.HTTP_RESPONSE_BODY_DECODED_SIZE],
		["renderBlockingStatus", _bugtrack_conventions_attributes.RESOURCE_RENDER_BLOCKING_STATUS],
		["deliveryType", _bugtrack_conventions_attributes._HTTP_RESPONSE_DELIVERY_TYPE]
	]);
	const attributesWithResourceTiming = {
		...attributes,
		...require_resourceTiming.resourceTimingToSpanAttributes(entry)
	};
	const endTimestamp = startTimestamp + duration;
	require_utils.startAndEndSpan(span, startTimestamp, endTimestamp, {
		name: spanStreamingEnabled ? domain || _bugtrack_core.RESOURCE_SPAN_NAME_FALLBACK : filteredUrl.replace(require_types.WINDOW.location.origin, ""),
		op,
		attributes: attributesWithResourceTiming
	});
}
/**
* Capture the information of the user agent.
* TODO(v12): Remove non-span-streaming attributes and measurements once the static trace lifecycle is removed
*/
function _trackNavigator(span, spanStreamingEnabled) {
	const navigator = require_types.WINDOW.navigator;
	if (!navigator) return;
	const connection = navigator.connection;
	if (connection) {
		if (connection.effectiveType) span.setAttribute(spanStreamingEnabled ? _bugtrack_conventions_attributes.NETWORK_CONNECTION_EFFECTIVE_TYPE : _bugtrack_conventions_attributes.EFFECTIVECONNECTIONTYPE, connection.effectiveType);
		if (connection.type) span.setAttribute(spanStreamingEnabled ? _bugtrack_conventions_attributes.NETWORK_CONNECTION_TYPE : _bugtrack_conventions_attributes.CONNECTIONTYPE, connection.type);
		if (require_utils.isMeasurementValue(connection.rtt)) {
			if (spanStreamingEnabled) span.setAttribute(_bugtrack_conventions_attributes.NETWORK_CONNECTION_RTT, connection.rtt);
			else if ((0, _bugtrack_core.spanToJSON)(span).attributes[_bugtrack_conventions_attributes.BUGTRACK_OP] === "pageload") (0, _bugtrack_core.setMeasurement)("connection.rtt", connection.rtt, "millisecond");
		}
	}
	if (require_utils.isMeasurementValue(navigator.deviceMemory)) {
		if (spanStreamingEnabled) span.setAttribute(_bugtrack_conventions_attributes.DEVICE_MEMORY_ESTIMATED_CAPACITY, navigator.deviceMemory);
		else span.setAttribute(_bugtrack_conventions_attributes.DEVICEMEMORY, `${navigator.deviceMemory} GB`);
	}
	if (require_utils.isMeasurementValue(navigator.hardwareConcurrency)) {
		if (spanStreamingEnabled) span.setAttribute(_bugtrack_conventions_attributes.DEVICE_PROCESSOR_COUNT, navigator.hardwareConcurrency);
		else span.setAttribute(_bugtrack_conventions_attributes.HARDWARECONCURRENCY, String(navigator.hardwareConcurrency));
	}
}
/**
* Use this to set any attributes we can take directly form the PerformanceResourceTiming entry.
*
* This is just a mapping function for entry->attribute to keep bundle-size minimal.
* Experimental properties are also accepted (see {@link ExperimentalResourceTimingProperty}).
* Assumes that all entry properties might be undefined for browser-specific differences.
* Only accepts string and number values for now and also sets 0-values.
*/
function _setResourceRequestAttributes(entry, attributes, properties) {
	properties.forEach(([entryKey, attributeKey]) => {
		const entryVal = entry[entryKey];
		if (entryVal != null && (typeof entryVal === "number" && entryVal < MAX_INT_AS_BYTES || typeof entryVal === "string")) attributes[attributeKey] = entryVal;
	});
}
exports._addNavigationSpans = _addNavigationSpans;
exports._addPaintSpan = _addPaintSpan;
exports._addResourceSpans = _addResourceSpans;
exports._setResourceRequestAttributes = _setResourceRequestAttributes;
exports.addPerformanceEntries = addPerformanceEntries;
exports.addResourceSpans = addResourceSpans;
exports.startTrackingLongAnimationFrames = startTrackingLongAnimationFrames;
exports.startTrackingLongTasks = startTrackingLongTasks;

//# sourceMappingURL=entries.js.map