let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_core_browser = require("@bugtrack/core/browser");
let _bugtrack_conventions_attributes = require("@bugtrack/conventions/attributes");
const require_types = require("../types.js");
// src/web-vitals/emitSpan.ts
/**
* Emits a web vital span. When `standalone` is set it is sent on its own as a v2 streamed span;
* otherwise it flows through the span streaming pipeline as a child of `parentSpan`.
*/
function _emitWebVitalSpan(options) {
	const { name, op, origin, metricName, value, attributes: passedAttributes, parentSpan, startTime, endTime, standalone, softNavigationId, navigationType } = options;
	const segmentSpan = parentSpan && (0, _bugtrack_core.getRootSpan)(parentSpan);
	const segmentName = segmentSpan ? (0, _bugtrack_core.spanToJSON)(segmentSpan).name : (0, _bugtrack_core.getCurrentScope)().getScopeData().transactionName;
	const attributes = {
		[_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: origin,
		[_bugtrack_conventions_attributes.BUGTRACK_OP]: op,
		[_bugtrack_conventions_attributes.BUGTRACK_EXCLUSIVE_TIME]: 0,
		[`browser.web_vital.${metricName}.value`]: value,
		[_bugtrack_conventions_attributes.BUGTRACK_TRANSACTION]: segmentName,
		[_bugtrack_conventions_attributes.BUGTRACK_SEGMENT_NAME]: segmentName,
		[_bugtrack_conventions_attributes.USER_AGENT_ORIGINAL]: require_types.WINDOW.navigator?.userAgent,
		...passedAttributes
	};
	if (parentSpan && (0, _bugtrack_core.spanToJSON)(parentSpan).attributes[_bugtrack_conventions_attributes.BUGTRACK_OP] === "pageload") attributes[_bugtrack_conventions_attributes.BUGTRACK_PAGELOAD_SPAN_ID] = parentSpan.spanContext().spanId;
	if (softNavigationId != null) attributes[_bugtrack_conventions_attributes.BROWSER_NAVIGATION_ID] = softNavigationId;
	if (navigationType) attributes[_bugtrack_conventions_attributes.BROWSER_NAVIGATION_TYPE] = navigationType;
	if (standalone) Object.assign(attributes, getReplayAttributes());
	const span = (0, _bugtrack_core_browser.startInactiveSpan)({
		name,
		attributes,
		startTime,
		parentSpan,
		experimental: standalone ? { standalone: true } : void 0
	});
	if (span) span.end(endTime ?? startTime);
}
function getReplayAttributes() {
	const replay = (0, _bugtrack_core.getClient)()?.getIntegrationByName("Replay");
	const replayId = replay?.getReplayId(true);
	if (!replayId) return {};
	return {
		[_bugtrack_conventions_attributes.BUGTRACK_REPLAY_ID]: replayId,
		"bugtrack._internal.replay_is_buffering": replay?.getRecordingMode() === "buffer" ? true : void 0
	};
}
exports._emitWebVitalSpan = _emitWebVitalSpan;

//# sourceMappingURL=emitSpan.js.map