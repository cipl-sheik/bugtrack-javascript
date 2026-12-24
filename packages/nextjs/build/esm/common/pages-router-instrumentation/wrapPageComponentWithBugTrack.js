import { addNonEnumerableProperty, captureException, extractTraceparentData, getCurrentScope, isObjectLike, withIsolationScope } from "@bugtrack/core";
// src/common/pages-router-instrumentation/wrapPageComponentWithBugTrack.ts
function storeCapturedEventIdOnError(error, eventId) {
	if (isObjectLike(error)) addNonEnumerableProperty(error, "__bugtrack_event_id__", eventId);
}
function isReactClassComponent(target) {
	return typeof target === "function" && target?.prototype?.isReactComponent;
}
/**
* Wraps a page component with BugTrack error instrumentation.
*/
function wrapPageComponentWithBugTrack(pageComponent) {
	if (isReactClassComponent(pageComponent)) return class BugTrackWrappedPageComponent extends pageComponent {
		render(...args) {
			return withIsolationScope(() => {
				const scope = getCurrentScope();
				const bugtrackTraceData = isObjectLike(this.props) && "_bugtrackTraceData" in this.props && typeof this.props._bugtrackTraceData === "string" ? this.props._bugtrackTraceData : void 0;
				if (bugtrackTraceData) {
					const traceparentData = extractTraceparentData(bugtrackTraceData);
					scope.setContext("trace", {
						span_id: traceparentData?.parentSpanId,
						trace_id: traceparentData?.traceId
					});
				}
				try {
					return super.render(...args);
				} catch (e) {
					storeCapturedEventIdOnError(e, captureException(e, { mechanism: {
						handled: false,
						type: "auto.function.nextjs.page_class"
					} }));
					throw e;
				}
			});
		}
	};
	else if (typeof pageComponent === "function") return new Proxy(pageComponent, { apply(target, thisArg, argArray) {
		return withIsolationScope(() => {
			const scope = getCurrentScope();
			const bugtrackTraceData = argArray?.[0]?._bugtrackTraceData;
			if (bugtrackTraceData) {
				const traceparentData = extractTraceparentData(bugtrackTraceData);
				scope.setContext("trace", {
					span_id: traceparentData?.parentSpanId,
					trace_id: traceparentData?.traceId
				});
			}
			try {
				return target.apply(thisArg, argArray);
			} catch (e) {
				storeCapturedEventIdOnError(e, captureException(e, { mechanism: {
					handled: false,
					type: "auto.function.nextjs.page_function"
				} }));
				throw e;
			}
		});
	} });
	else return pageComponent;
}
export { wrapPageComponentWithBugTrack };

//# sourceMappingURL=wrapPageComponentWithBugTrack.js.map