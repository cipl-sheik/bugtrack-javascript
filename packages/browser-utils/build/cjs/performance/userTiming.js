let _bugtrack_conventions_attributes = require("@bugtrack/conventions/attributes");
let _bugtrack_core = require("@bugtrack/core");
const require_utils = require("./utils.js");
const require_utils$1 = require("../web-vitals/utils.js");
// src/performance/userTiming.ts
const INTEGRATION_NAME = "UserTiming";
const _userTimingIntegration = ((options = {}) => {
	return {
		name: INTEGRATION_NAME,
		setup(client) {
			const performance = require_utils.getBrowserPerformanceAPI();
			if (!performance?.getEntries) return;
			let performanceCursor = 0;
			client.on("beforeIdleSpanEnd", (idleSpan) => {
				const { attributes, start_timestamp: parentStartTimestamp } = (0, _bugtrack_core.spanToJSON)(idleSpan);
				const parentOp = attributes[_bugtrack_conventions_attributes.BUGTRACK_OP];
				if (parentOp !== "pageload" && parentOp !== "navigation") return;
				const requestStart = require_utils$1.getNavigationEntry(false)?.requestStart ?? 0;
				const performanceEntries = performance.getEntries();
				for (const entry of performanceEntries.slice(performanceCursor)) {
					if (entry.entryType !== "mark" && entry.entryType !== "measure") continue;
					const startTimestamp = (0, _bugtrack_core._INTERNAL_performanceTimeToSeconds)(entry.startTime);
					if (!startTimestamp) continue;
					if (parentOp === "navigation" && parentStartTimestamp && startTimestamp < parentStartTimestamp) continue;
					_addUserTimingSpan(idleSpan, entry, startTimestamp, (0, _bugtrack_core._INTERNAL_performanceTimeToSeconds)(entry.startTime + Math.max(0, entry.duration), entry.startTime), (0, _bugtrack_core._INTERNAL_performanceTimeToSeconds)(requestStart, entry.startTime), options.ignore ?? []);
				}
				performanceCursor = performanceEntries.length;
			});
		}
	};
});
/**
* Captures spans created with the browser's User Timing APIs, `performance.mark` and `performance.measure`.
*
* The integration must be explicitly added to `BugTrack.init`. Entries are attached to the active pageload or
* navigation span when it ends.
*
* @example
* ```ts
* BugTrack.init({
*   integrations: [
*     BugTrack.browserTracingIntegration(),
*     BugTrack.userTimingIntegration({
*       ignore: ['third-party-mark', /framework-measure/],
*     }),
*   ],
* });
* ```
*/
const userTimingIntegration = (0, _bugtrack_core.defineIntegration)(_userTimingIntegration);
/**
* Creates a span for a browser User Timing entry.
* Exported only for tests.
*/
function _addUserTimingSpan(parentSpan, entry, startTimestamp, endTimestamp, requestTimestamp, ignore) {
	if (isReact19MeasureEntry(entry) || (0, _bugtrack_core.stringMatchesSomePattern)(entry.name, ignore)) return;
	const spanStartTimestamp = Math.max(startTimestamp, requestTimestamp);
	const attributes = { [_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: `auto.browser.user_timing.${entry.entryType}` };
	if (spanStartTimestamp !== startTimestamp) {
		attributes["bugtrack.browser.measure_happened_before_request"] = true;
		attributes["bugtrack.browser.measure_start_time"] = spanStartTimestamp;
	}
	addDetailToSpanAttributes(attributes, entry);
	if (spanStartTimestamp <= endTimestamp) require_utils.startAndEndSpan(parentSpan, spanStartTimestamp, endTimestamp, {
		name: entry.name,
		op: entry.entryType,
		attributes
	});
}
/**
* React 19.2+ creates performance.measure entries for component renders.
* We can identify them by the `detail.devtools.track` property being set to 'Components ⚛'.
* See https://react.dev/reference/dev-tools/react-performance-tracks.
*/
function isReact19MeasureEntry(entry) {
	if (entry.entryType !== "measure") return;
	try {
		return entry.detail.devtools.track === "Components ⚛";
	} catch {
		return;
	}
}
function addDetailToSpanAttributes(attributes, entry) {
	try {
		const detail = entry.detail;
		if (!detail) return;
		if (typeof detail === "object") {
			for (const [key, value] of Object.entries(detail)) if (value && (0, _bugtrack_core.isPrimitive)(value)) attributes[`bugtrack.browser.measure.detail.${key}`] = value;
			else if (value !== void 0) try {
				attributes[`bugtrack.browser.measure.detail.${key}`] = JSON.stringify(value);
			} catch {}
			return;
		}
		if ((0, _bugtrack_core.isPrimitive)(detail)) {
			attributes["bugtrack.browser.measure.detail"] = detail;
			return;
		}
		try {
			attributes["bugtrack.browser.measure.detail"] = JSON.stringify(detail);
		} catch {}
	} catch {}
}
exports._addUserTimingSpan = _addUserTimingSpan;
exports.userTimingIntegration = userTimingIntegration;

//# sourceMappingURL=userTiming.js.map