import { BUGTRACK_OP, BUGTRACK_SEGMENT_NAME_SOURCE } from "@bugtrack/conventions/attributes";
import { spanToStaticSpanJSON } from "@bugtrack/core";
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
	const attributes = spanToStaticSpanJSON(span).data;
	return {
		attributes,
		getName: () => spanToStaticSpanJSON(span).description,
		setName: (name) => {
			const source = attributes[BUGTRACK_SEGMENT_NAME_SOURCE];
			span.updateName(name);
			span.setAttribute(BUGTRACK_SEGMENT_NAME_SOURCE, source);
		},
		setOp: (op) => {
			span.setAttribute(BUGTRACK_OP, op);
		}
	};
}
export { createLiveRootSpanAdapter };

//# sourceMappingURL=liveRootSpanAdapter.js.map