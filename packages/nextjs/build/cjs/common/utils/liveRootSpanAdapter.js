let _bugtrack_conventions_attributes = require("@bugtrack/conventions/attributes");
let _bugtrack_core = require("@bugtrack/core");
// src/common/utils/liveRootSpanAdapter.ts
/**
* Adapts a live `Span` to the `MutableRootSpan` shape the root-span enhancers operate on.
*
* The enhancers run in a `spanEnd` hook (before the span is serialized/frozen), so their writes flow
* into both the legacy transaction event and the streamed span JSON without a separate code path.
*
* `setName` is deliberately not `span.updateName()`: `updateName` stamps `bugtrack.source: 'custom'` as a
* side effect, which would clobber the source the enhancers set (or a `route`/`url` source hoisted at
* span start). We preserve the current source across the rename so only explicit source writes take effect.
*/
function createLiveRootSpanAdapter(span) {
	const attributes = (0, _bugtrack_core.spanToStaticSpanJSON)(span).data;
	return {
		attributes,
		getName: () => (0, _bugtrack_core.spanToStaticSpanJSON)(span).description,
		setName: (name) => {
			const source = attributes[_bugtrack_conventions_attributes.BUGTRACK_SEGMENT_NAME_SOURCE];
			span.updateName(name);
			span.setAttribute(_bugtrack_conventions_attributes.BUGTRACK_SEGMENT_NAME_SOURCE, source);
		},
		setOp: (op) => {
			span.setAttribute(_bugtrack_conventions_attributes.BUGTRACK_OP, op);
		}
	};
}
exports.createLiveRootSpanAdapter = createLiveRootSpanAdapter;

//# sourceMappingURL=liveRootSpanAdapter.js.map