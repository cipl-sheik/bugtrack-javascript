let _bugtrack_conventions_attributes = require("@bugtrack/conventions/attributes");
let _bugtrack_conventions_op = require("@bugtrack/conventions/op");
let _bugtrack_core = require("@bugtrack/core");
const require_nextSpanAttributes = require("../nextSpanAttributes.js");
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
	if ((0, _bugtrack_core.isObjectLike)(commonObject)) {
		const memoIsolationScope = commonIsolationScopeMap.get(commonObject);
		if (memoIsolationScope) return memoIsolationScope;
		else {
			const newIsolationScope = new _bugtrack_core.Scope();
			commonIsolationScopeMap.set(commonObject, newIsolationScope);
			return newIsolationScope;
		}
	} else return new _bugtrack_core.Scope();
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
	const segment = spanAttributes[require_nextSpanAttributes.ATTR_NEXT_SEGMENT];
	const route = rootSpanAttributes[_bugtrack_conventions_attributes.HTTP_ROUTE];
	const enhancedName = segment === PAGE_SEGMENT ? "Page" : "Layout";
	const enhancedDescription = getEnhancedResolveSegmentSpanName({
		segment,
		route: typeof route === "string" ? route : ""
	});
	activeSpan.updateName((0, _bugtrack_core.hasSpanStreamingEnabled)(client) ? enhancedName : enhancedDescription);
	activeSpan.setAttributes({
		[_bugtrack_conventions_attributes.BUGTRACK_NEXTJS_SSR_FUNCTION_TYPE]: segment === PAGE_SEGMENT ? "Page" : "Layout",
		[_bugtrack_conventions_attributes.BUGTRACK_NEXTJS_SSR_FUNCTION_ROUTE]: route,
		[_bugtrack_conventions_attributes.BUGTRACK_OP]: _bugtrack_conventions_op.FUNCTION,
		[_bugtrack_conventions_attributes.BUGTRACK_DESCRIPTION]: enhancedDescription,
		[_bugtrack_conventions_attributes.CODE_FUNCTION_NAME]: enhancedName,
		[_bugtrack_conventions_attributes.HTTP_ROUTE]: route
	});
	(0, _bugtrack_core.INTERNAL_setSegmentNameSourceIfSegment)(activeSpan, "route");
}
exports.commonObjectToIsolationScope = commonObjectToIsolationScope;
exports.getEnhancedResolveSegmentSpanName = getEnhancedResolveSegmentSpanName;
exports.isResolveSegmentSpan = isResolveSegmentSpan;
exports.maybeEnhanceServerComponentSpanName = maybeEnhanceServerComponentSpanName;

//# sourceMappingURL=tracingUtils.js.map