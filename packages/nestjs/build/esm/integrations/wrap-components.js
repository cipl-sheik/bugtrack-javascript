import { getActiveSpan, isThenable, startInactiveSpan, startSpan, startSpanManual, withActiveSpan } from "@bugtrack/core";
import { instrumentObservable } from "../observable.js";
import { getMiddlewareSpanOptions, getNextProxy, isTargetPatched } from "./helpers.js";
// src/integrations/wrap-components.ts
/**
* Shared span-emitting logic for `@Injectable`
* (middleware/guard/pipe/interceptor) and `@Catch` (exception filter) classes.
* Used by the orchestrion channel subscriber.
*/
const methodProxies = /* @__PURE__ */ new WeakSet();
function createMethodProxy(method, handler) {
	const proxy = new Proxy(method, handler);
	methodProxies.add(proxy);
	return proxy;
}
/**
* Excludes methods already proxied, such as a class that inherits from a patched parent.
* Wrapping those again would create duplicate spans.
*/
function isUnwrappedMethod(method) {
	return typeof method === "function" && !methodProxies.has(method);
}
function patchInterceptor(target, intercept, seenContexts) {
	return createMethodProxy(intercept, { apply: (originalIntercept, thisArg, argsIntercept) => {
		const context = argsIntercept[0];
		const next = argsIntercept[1];
		const parentSpan = getActiveSpan();
		let afterSpan;
		if (!context || !next || typeof next.handle !== "function" || target.name === "BugTrackTracingInterceptor") return originalIntercept.apply(thisArg, argsIntercept);
		return startSpanManual(getMiddlewareSpanOptions(target, void 0, "interceptor"), (beforeSpan) => {
			next.handle = new Proxy(next.handle, { apply: (originalHandle, thisArgHandle, argsHandle) => {
				beforeSpan.end();
				const run = () => {
					const handleReturn = Reflect.apply(originalHandle, thisArgHandle, argsHandle);
					if (!seenContexts.has(context)) {
						seenContexts.add(context);
						afterSpan = startInactiveSpan(getMiddlewareSpanOptions(target, "Interceptors - After Route", "interceptor"));
					}
					return handleReturn;
				};
				return parentSpan ? withActiveSpan(parentSpan, run) : run();
			} });
			let returned;
			try {
				returned = originalIntercept.apply(thisArg, argsIntercept);
			} catch (e) {
				beforeSpan.end();
				afterSpan?.end();
				throw e;
			}
			if (isThenable(returned)) return returned.then((observable) => {
				if (afterSpan) instrumentObservable(observable, afterSpan);
				else beforeSpan.end();
				return observable;
			}, (e) => {
				beforeSpan.end();
				afterSpan?.end();
				throw e;
			});
			if (!afterSpan) {
				beforeSpan.end();
				return returned;
			}
			if (typeof returned.subscribe === "function") instrumentObservable(returned, afterSpan);
			return returned;
		});
	} });
}
/**
* Patch an `@Injectable`-decorated class's prototype methods so each runtime
* invocation opens the corresponding middleware/guard/pipe/interceptor span.
* The runtime guards (req/res/next, context, value+metadata) avoid false
* positives on non-middleware classes that happen to expose a same-named
* method.
*/
function patchInjectableTarget(target, seenContexts) {
	const proto = target?.prototype;
	if (!proto || target.__BUGTRACK_INTERNAL__ || isTargetPatched(target, "bugtrackPatchedInjectable")) return;
	if (isUnwrappedMethod(proto.use)) proto.use = createMethodProxy(proto.use, { apply: (originalUse, thisArgUse, argsUse) => {
		const [req, res, next] = argsUse;
		if (!req || !res || !next || typeof next !== "function") return originalUse.apply(thisArgUse, argsUse);
		const prevSpan = getActiveSpan();
		return startSpanManual(getMiddlewareSpanOptions(target), (span) => {
			const nextProxy = getNextProxy(next, span, prevSpan);
			const rest = argsUse.slice(3);
			return originalUse.apply(thisArgUse, [
				req,
				res,
				nextProxy,
				...rest
			]);
		});
	} });
	if (isUnwrappedMethod(proto.canActivate)) proto.canActivate = createMethodProxy(proto.canActivate, { apply: (originalCanActivate, thisArg, args) => {
		if (!args[0]) return originalCanActivate.apply(thisArg, args);
		return startSpan(getMiddlewareSpanOptions(target, void 0, "guard"), () => originalCanActivate.apply(thisArg, args));
	} });
	if (isUnwrappedMethod(proto.transform)) proto.transform = createMethodProxy(proto.transform, { apply: (originalTransform, thisArg, args) => {
		if (!args[0] || !args[1]) return originalTransform.apply(thisArg, args);
		return startSpan(getMiddlewareSpanOptions(target, void 0, "pipe"), () => originalTransform.apply(thisArg, args));
	} });
	if (isUnwrappedMethod(proto.intercept)) proto.intercept = patchInterceptor(target, proto.intercept, seenContexts);
}
/**
* Patch an exception filter's prototype `catch` so each invocation opens an
* `exception_filter` span. The runtime guard (exception + host present) avoids
* false positives.
*/
function patchCatchTarget(target) {
	const proto = target?.prototype;
	if (!proto || !isUnwrappedMethod(proto.catch) || target.__BUGTRACK_INTERNAL__ || isTargetPatched(target, "bugtrackPatchedCatch")) return;
	proto.catch = createMethodProxy(proto.catch, { apply: (originalCatch, thisArg, args) => {
		const [exception, host] = args;
		if (!exception || !host) return originalCatch.apply(thisArg, args);
		return startSpan(getMiddlewareSpanOptions(target, void 0, "exception_filter"), () => originalCatch.apply(thisArg, args));
	} });
}
export { patchCatchTarget, patchInjectableTarget };

//# sourceMappingURL=wrap-components.js.map