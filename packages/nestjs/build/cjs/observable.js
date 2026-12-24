let _bugtrack_core = require("@bugtrack/core");
// src/observable.ts
/**
* Adds instrumentation to a js observable and attaches the span to an active
* parent span.
*/
function instrumentObservable(observable, activeSpan, onError) {
	if (activeSpan) observable.subscribe = new Proxy(observable.subscribe, { apply: (originalSubscribe, thisArgSubscribe, argsSubscribe) => {
		return (0, _bugtrack_core.withActiveSpan)(activeSpan, () => {
			const subscribeArgs = onError ? withErrorCallback(argsSubscribe, onError) : argsSubscribe;
			const subscription = originalSubscribe.apply(thisArgSubscribe, subscribeArgs);
			subscription.add(() => activeSpan.end());
			return subscription;
		});
	} });
}
/** Returns `subscribe()` arguments whose error handler calls `onError` first. */
function withErrorCallback(args, onError) {
	const [observer] = args;
	if (observer && typeof observer === "object") return [wrapObserver(observer, onError), ...args.slice(1)];
	const wrapped = [...args];
	wrapped[1] = wrapErrorHandler(args[1], onError);
	return wrapped;
}
function wrapObserver(observer, onError) {
	return new Proxy(observer, { get(target, property) {
		const value = Reflect.get(target, property, target);
		if (property === "error") return wrapErrorHandler(value, onError, target);
		if ((property === "next" || property === "complete") && typeof value === "function") return (...args) => Reflect.apply(value, target, args);
		return value;
	} });
}
function wrapErrorHandler(errorHandler, onError, thisArg) {
	return function(error) {
		onError(error);
		if (typeof errorHandler !== "function") throw error;
		return Reflect.apply(errorHandler, thisArg ?? this, [error]);
	};
}
exports.instrumentObservable = instrumentObservable;

//# sourceMappingURL=observable.js.map