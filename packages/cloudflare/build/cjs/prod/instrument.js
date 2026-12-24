let _bugtrack_core = require("@bugtrack/core");
// src/instrument.ts
const GLOBAL_KEY = "__BUGTRACK_INSTRUMENTED_MAP__";
function getInstrumentedMap() {
	const globalObj = globalThis;
	if (!globalObj[GLOBAL_KEY]) globalObj[GLOBAL_KEY] = /* @__PURE__ */ new WeakMap();
	return globalObj[GLOBAL_KEY];
}
/**
* Check if a value can be used as a WeakMap key.
* WeakMap keys must be objects or non-registered symbols.
*/
function isWeakMapKey(value) {
	return (0, _bugtrack_core.isObjectLike)(value) || typeof value === "function";
}
/**
* Mark an object as instrumented, storing the instrumented version.
* @param original The original uninstrumented object
* @param instrumented The instrumented version (defaults to original if not provided)
*/
function markAsInstrumented(original, instrumented) {
	try {
		if (isWeakMapKey(original)) getInstrumentedMap().set(original, instrumented ?? original);
		if (isWeakMapKey(instrumented) && instrumented !== original) getInstrumentedMap().set(instrumented, instrumented);
	} catch {}
}
/**
* Get the instrumented version of an object, if available.
* Returns the instrumented version if the object was previously instrumented,
* or undefined if not found.
*/
function getInstrumented(obj) {
	try {
		if (isWeakMapKey(obj)) return getInstrumentedMap().get(obj);
		return;
	} catch {
		return;
	}
}
/**
* Returns the already-instrumented version of `original` if one exists,
* otherwise calls `instrumentFn` to create it, marks the mapping, and returns it.
*
* @param noMark - If true, skips storing the original→instrumented mapping.
*/
function ensureInstrumented(original, instrumentFn, noMark) {
	const existing = getInstrumented(original);
	if (existing) return existing;
	const instrumented = instrumentFn(original);
	if (!noMark) markAsInstrumented(original, instrumented);
	return instrumented;
}
/**
* Applies `wrap` to `Class` unless `Class` is already an instrumented wrapper.
*
* Emitted by the Vite auto-instrumentation transform for classes the worker entry only re-exports:
* such a class may already be hand-wrapped with `instrument*WithBugTrack` in the module it comes
* from, which the build cannot see. Wrapping again would nest two proxies and instrument the same
* work twice, duplicated child spans, so the hand-wrapped class is returned as-is. Not part of the
* public API, hand-written wrapper calls are deliberately left untouched by this guard.
*/
function _INTERNAL_wrapUnlessInstrumented(wrap, optionsCallback, Class) {
	return getInstrumented(Class) === Class ? Class : wrap(optionsCallback, Class);
}
/**
* Returns the names of the bindings whose class one of `modules` exports as an instrumented wrapper.
*
* Emitted by the Vite auto-instrumentation transform for classes that a module wraps in its own transform, after
* the transform of the worker entry (the `worker.exports` file of a Void app). The entry cannot know at build time
* which of these classes are wrapped, and only an instrumented receiver strips the trace argument of an RPC call.
* Not part of the public API.
*/
function _INTERNAL_instrumentedBindings(bindings, ...modules) {
	return bindings.filter(([, className]) => modules.some((module) => {
		const Class = module[className];
		return isWeakMapKey(Class) && getInstrumented(Class) === Class;
	})).map(([bindingName]) => bindingName);
}
exports._INTERNAL_instrumentedBindings = _INTERNAL_instrumentedBindings;
exports._INTERNAL_wrapUnlessInstrumented = _INTERNAL_wrapUnlessInstrumented;
exports.ensureInstrumented = ensureInstrumented;
exports.getInstrumented = getInstrumented;
exports.markAsInstrumented = markAsInstrumented;

//# sourceMappingURL=instrument.js.map