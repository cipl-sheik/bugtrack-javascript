import { BUGTRACK_DESCRIPTION, BUGTRACK_NEXTJS_SSR_FUNCTION_ROUTE, BUGTRACK_NEXTJS_SSR_FUNCTION_TYPE, BUGTRACK_OP, CODE_FUNCTION_NAME, HTTP_ROUTE } from "@bugtrack/conventions/attributes";
import { FUNCTION } from "@bugtrack/conventions/op";
import { INTERNAL_setSegmentNameSourceIfSegment, Scope, hasSpanStreamingEnabled, isObjectLike } from "@bugtrack/core";
import { ATTR_NEXT_SEGMENT } from "../nextSpanAttributes.js";
// src/common/utils/tracingUtils.ts
const PAGE_SEGMENT = "__PAGE__";
const commonIsolationScopeMap = /* @__PURE__ */ new WeakMap();
/**
* Takes a shared (garbage collectable) object between resources, e.g. a headers object shared between Next.js server components and returns a common propagation context.
*
* @param commonObject The shared object.
* @param isolationScope The isolationScope that should be shared between all the resources if no isolation scope was created yet.
* @returns the shared isolation scope.
*/
function commonObjectToIsolationScope(commonObject) {
	if (isObjectLike(commonObject)) {
		const memoIsolationScope = commonIsolationScopeMap.get(commonObject);
		if (memoIsolationScope) return memoIsolationScope;
		else {
			const newIsolationScope = new Scope();
			commonIsolationScopeMap.set(commonObject, newIsolationScope);
			return newIsolationScope;
		}
	} else return new Scope();
}
/**
* Checks if the span is a resolve segment span.
* @param spanAttributes The attributes of the span to check.
* @returns True if the span is a resolve segment span, false otherwise.
*/
function isResolveSegmentSpan(spanAttributes) {
	return spanAttributes["next.span_type"] === "NextNodeServer.getLayoutOrPageModule" && spanAttributes["next.span_name"] === "resolve segment modules" && typeof spanAttributes["next.segment"] === "string";
}
/**
* Returns the enhanced name for a resolve segment span.
* @param segment The segment of the resolve segment span.
* @param route The route of the resolve segment span.
* @returns The enhanced name for the resolve segment span.
*/
function getEnhancedResolveSegmentSpanName({ segment, route }) {
	if (segment === PAGE_SEGMENT) return `resolve page server component "${route}"`;
	if (segment === "") return "resolve root layout server component";
	return `resolve layout server component "${segment}"`;
}
/**
* Maybe enhances the span name for a resolve segment span.
* If the span is not a resolve segment span, this function does nothing.
* @param activeSpan The active span.
* @param spanAttributes The attributes of the span to check.
* @param rootSpanAttributes The attributes of the according root span.
*/
function maybeEnhanceServerComponentSpanName(activeSpan, spanAttributes, rootSpanAttributes, client) {
	if (!isResolveSegmentSpan(spanAttributes)) return;
	const segment = spanAttributes[ATTR_NEXT_SEGMENT];
	const route = rootSpanAttributes[HTTP_ROUTE];
	const enhancedName = segment === PAGE_SEGMENT ? "Page" : "Layout";
	const enhancedDescription = getEnhancedResolveSegmentSpanName({
		segment,
		route: typeof route === "string" ? route : ""
	});
	activeSpan.updateName(hasSpanStreamingEnabled(client) ? enhancedName : enhancedDescription);
	activeSpan.setAttributes({
		[BUGTRACK_NEXTJS_SSR_FUNCTION_TYPE]: segment === PAGE_SEGMENT ? "Page" : "Layout",
		[BUGTRACK_NEXTJS_SSR_FUNCTION_ROUTE]: route,
		[BUGTRACK_OP]: FUNCTION,
		[BUGTRACK_DESCRIPTION]: enhancedDescription,
		[CODE_FUNCTION_NAME]: enhancedName,
		[HTTP_ROUTE]: route
	});
	INTERNAL_setSegmentNameSourceIfSegment(activeSpan, "route");
}
export { commonObjectToIsolationScope, getEnhancedResolveSegmentSpanName, isResolveSegmentSpan, maybeEnhanceServerComponentSpanName };

//# sourceMappingURL=tracingUtils.js.map