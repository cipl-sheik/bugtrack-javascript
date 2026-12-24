import { addNonEnumerableProperty, isObjectLike } from "@bugtrack/core";
import { getActiveSpan as getActiveSpan$1, startSpanManual, withActiveSpan } from "@bugtrack/node";
import { getMiddlewareSpanOptions } from "./utils.js";
// src/server/middleware.ts
const BUGTRACK_WRAPPED = "__BUGTRACK_WRAPPED__";
const BUGTRACK_INTERNAL = "__BUGTRACK_INTERNAL__";
/**
* Creates a proxy for the next function that ends the current span and restores the parent span.
* This ensures that subsequent middleware spans are children of the root span, not nested children.
*/
function getNextProxy(next, span, prevSpan, nextState) {
	return new Proxy(next, { apply: (originalNext, thisArgNext, argsNext) => {
		nextState.called = true;
		span.end();
		if (prevSpan) return withActiveSpan(prevSpan, () => {
			return Reflect.apply(originalNext, thisArgNext, argsNext);
		});
		return Reflect.apply(originalNext, thisArgNext, argsNext);
	} });
}
/**
* Wraps a TanStack Start middleware with BugTrack instrumentation to create spans.
*/
function wrapMiddlewareWithBugTrack(middleware, options) {
	if (middleware[BUGTRACK_WRAPPED] || middleware["__BUGTRACK_INTERNAL__"]) return middleware;
	if (middleware.options?.server) {
		middleware.options.server = new Proxy(middleware.options.server, { apply: (originalServer, thisArgServer, argsServer) => {
			const prevSpan = getActiveSpan$1();
			return startSpanManual(getMiddlewareSpanOptions(options.name), async (span) => {
				const nextState = { called: false };
				const middlewareArgs = argsServer[0];
				if (isObjectLike(middlewareArgs) && typeof middlewareArgs.next === "function") middlewareArgs.next = getNextProxy(middlewareArgs.next, span, prevSpan, nextState);
				try {
					const result = await originalServer.apply(thisArgServer, argsServer);
					if (!nextState.called) span.end();
					return result;
				} catch (e) {
					span.end();
					throw e;
				}
			});
		} });
		addNonEnumerableProperty(middleware, BUGTRACK_WRAPPED, true);
	}
	return middleware;
}
/**
* Wraps multiple TanStack Start middlewares with BugTrack instrumentation.
* Object keys are used as span names to avoid users having to specify this manually.
*
* @example
* ```ts
* import { wrapMiddlewaresWithBugTrack } from '@bugtrack/tanstackstart-react';
*
* const wrappedMiddlewares = wrapMiddlewaresWithBugTrack({
*   authMiddleware,
*   loggingMiddleware,
* });
*
* createServerFn().middleware(wrappedMiddlewares)
* ```
*
* @param middlewares - An object containing middlewares
* @returns An array of wrapped middlewares
*/
function wrapMiddlewaresWithBugTrack(middlewares) {
	return Object.entries(middlewares).map(([name, middleware]) => {
		return wrapMiddlewareWithBugTrack(middleware, { name });
	});
}
export { BUGTRACK_INTERNAL, wrapMiddlewaresWithBugTrack };

//# sourceMappingURL=middleware.js.map