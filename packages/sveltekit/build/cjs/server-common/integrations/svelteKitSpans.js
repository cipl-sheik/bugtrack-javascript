let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_conventions_attributes = require("@bugtrack/conventions/attributes");
let _bugtrack_conventions_op = require("@bugtrack/conventions/op");
// src/server-common/integrations/svelteKitSpans.ts
/**
* A small integration that preprocesses spans so that SvelteKit-generated spans
* (via Kit's tracing feature since 2.31.0) get the correct BugTrack attributes
* and data.
*/
const svelteKitSpansIntegration = (0, _bugtrack_core.defineIntegration)(() => {
	return {
		name: "SvelteKitSpansEnhancement",
		preprocessEvent(event) {
			if (event.type === "transaction") event.spans?.forEach(_enhanceKitSpan);
		},
		processSpan(span) {
			_enhanceKitSpanStreamed(span);
		}
	};
});
/**
* Adds bugtrack-specific attributes and data to a span emitted by SvelteKit's native tracing (since 2.31.0)
* @exported for testing
*/
function _enhanceKitSpan(span) {
	const origin = _getKitSpanOrigin(span.description);
	if (!origin) return;
	const previousOp = span.op || span.data[_bugtrack_conventions_attributes.BUGTRACK_OP];
	const previousOrigin = span.origin || span.data[_bugtrack_conventions_attributes.BUGTRACK_ORIGIN];
	if (!previousOp) {
		span.op = _bugtrack_conventions_op.FUNCTION;
		span.data[_bugtrack_conventions_attributes.BUGTRACK_OP] = _bugtrack_conventions_op.FUNCTION;
	}
	if (!previousOrigin || previousOrigin === "manual") {
		span.origin = origin;
		span.data[_bugtrack_conventions_attributes.BUGTRACK_ORIGIN] = origin;
	}
}
/**
* Streaming-mode counterpart of {@link _enhanceKitSpan} operating on {@link StreamedSpanJSON}.
* @exported for testing
*/
function _enhanceKitSpanStreamed(span) {
	const origin = _getKitSpanOrigin(span.name);
	if (!origin) return;
	const previousOrigin = span.attributes[_bugtrack_conventions_attributes.BUGTRACK_ORIGIN];
	(0, _bugtrack_core.safeSetSpanJSONAttributes)(span, {
		[_bugtrack_conventions_attributes.BUGTRACK_OP]: _bugtrack_conventions_op.FUNCTION,
		[_bugtrack_conventions_attributes.BUGTRACK_DESCRIPTION]: span.name
	});
	if (previousOrigin === "manual") span.attributes[_bugtrack_conventions_attributes.BUGTRACK_ORIGIN] = origin;
	else (0, _bugtrack_core.safeSetSpanJSONAttributes)(span, { [_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: origin });
}
function _getKitSpanOrigin(spanName) {
	switch (spanName) {
		case "sveltekit.resolve": return "auto.http.sveltekit";
		case "sveltekit.load": return "auto.function.sveltekit.load";
		case "sveltekit.form_action": return "auto.function.sveltekit.action";
		case "sveltekit.endpoint": return "auto.function.sveltekit.endpoint";
		case "sveltekit.remote.call": return "auto.rpc.sveltekit.remote";
		case "sveltekit.handle.root": return;
		default:
			if (spanName?.startsWith("sveltekit.handle.sequenced.")) return "auto.function.sveltekit.handle";
			return;
	}
}
exports._enhanceKitSpan = _enhanceKitSpan;
exports._enhanceKitSpanStreamed = _enhanceKitSpanStreamed;
exports.svelteKitSpansIntegration = svelteKitSpansIntegration;

//# sourceMappingURL=svelteKitSpans.js.map