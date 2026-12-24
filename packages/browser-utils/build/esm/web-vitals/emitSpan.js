import { getClient, getCurrentScope, getRootSpan, spanToJSON } from "@bugtrack/core";
import { startInactiveSpan } from "@bugtrack/core/browser";
import { BROWSER_NAVIGATION_ID, BROWSER_NAVIGATION_TYPE, BUGTRACK_EXCLUSIVE_TIME, BUGTRACK_OP, BUGTRACK_ORIGIN, BUGTRACK_PAGELOAD_SPAN_ID, BUGTRACK_REPLAY_ID, BUGTRACK_SEGMENT_NAME, BUGTRACK_TRANSACTION, USER_AGENT_ORIGINAL } from "@bugtrack/conventions/attributes";
import { WINDOW } from "../types.js";
// src/web-vitals/emitSpan.ts
/**
* Emits a web vital span. When `standalone` is set it is sent on its own as a v2 streamed span;
* otherwise it flows through the span streaming pipeline as a child of `parentSpan`.
*/
function _emitWebVitalSpan(options) {
	const { name, op, origin, metricName, value, attributes: passedAttributes, parentSpan, startTime, endTime, standalone, softNavigationId, navigationType } = options;
	const segmentSpan = parentSpan && getRootSpan(parentSpan);
	const segmentName = segmentSpan ? spanToJSON(segmentSpan).name : getCurrentScope().getScopeData().transactionName;
	const attributes = {
		[BUGTRACK_ORIGIN]: origin,
		[BUGTRACK_OP]: op,
		[BUGTRACK_EXCLUSIVE_TIME]: 0,
		[`browser.web_vital.${metricName}.value`]: value,
		[BUGTRACK_TRANSACTION]: segmentName,
		[BUGTRACK_SEGMENT_NAME]: segmentName,
		[USER_AGENT_ORIGINAL]: WINDOW.navigator?.userAgent,
		...passedAttributes
	};
	if (parentSpan && spanToJSON(parentSpan).attributes[BUGTRACK_OP] === "pageload") attributes[BUGTRACK_PAGELOAD_SPAN_ID] = parentSpan.spanContext().spanId;
	if (softNavigationId != null) attributes[BROWSER_NAVIGATION_ID] = softNavigationId;
	if (navigationType) attributes[BROWSER_NAVIGATION_TYPE] = navigationType;
	if (standalone) Object.assign(attributes, getReplayAttributes());
	const span = startInactiveSpan({
		name,
		attributes,
		startTime,
		parentSpan,
		experimental: standalone ? { standalone: true } : void 0
	});
	if (span) span.end(endTime ?? startTime);
}
function getReplayAttributes() {
	const replay = getClient()?.getIntegrationByName("Replay");
	const replayId = replay?.getReplayId(true);
	if (!replayId) return {};
	return {
		[BUGTRACK_REPLAY_ID]: replayId,
		"bugtrack._internal.replay_is_buffering": replay?.getRecordingMode() === "buffer" ? true : void 0
	};
}
export { _emitWebVitalSpan };

//# sourceMappingURL=emitSpan.js.map