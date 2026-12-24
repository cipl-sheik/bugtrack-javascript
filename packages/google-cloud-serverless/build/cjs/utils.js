let _bugtrack_core = require("@bugtrack/core");
// src/utils.ts
/**
* @param fn function to run
* @returns function which runs in the newly created domain or in the existing one
*/
function domainify(fn) {
	return (...args) => (0, _bugtrack_core.withIsolationScope)(() => fn(...args));
}
/**
* @param source function to be wrapped
* @param wrap wrapping function that takes source and returns a wrapper
* @param overrides properties to override in the source
* @returns wrapped function
*/
function proxyFunction(source, wrap, overrides) {
	const wrapper = wrap(source);
	const handler = { apply: (_target, thisArg, args) => {
		return wrapper.apply(thisArg, args);
	} };
	if (overrides) handler.get = (target, prop) => {
		if (Object.prototype.hasOwnProperty.call(overrides, prop)) return overrides[prop];
		return target[prop];
	};
	return new Proxy(source, handler);
}
/**
* Marks an event as unhandled by adding a span processor to the passed scope.
*/
function markEventUnhandled(scope, type) {
	scope.addEventProcessor((event) => {
		(0, _bugtrack_core.addExceptionMechanism)(event, {
			handled: false,
			type
		});
		return event;
	});
	return scope;
}
/**
* Resolves the name of the currently executing cloud function.
*
* `FUNCTION_TARGET` ("the function to be executed") is set by GCP for every deployed function, and
* by the functions-framework when running locally, where `K_SERVICE` is absent. `K_SERVICE` is the
* Cloud Run service the function runs as; the two differ whenever the entry point is named
* separately from the service, as in `gcloud run deploy my-service --function myHandler`.
*/
function getFunctionName() {
	return process.env.FUNCTION_TARGET || process.env.K_SERVICE || void 0;
}
exports.domainify = domainify;
exports.getFunctionName = getFunctionName;
exports.markEventUnhandled = markEventUnhandled;
exports.proxyFunction = proxyFunction;

//# sourceMappingURL=utils.js.map