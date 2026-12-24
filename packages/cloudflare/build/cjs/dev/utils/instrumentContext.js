const require_instrumentDurableObjectStorage = require("../instrumentations/instrumentDurableObjectStorage.js");
const require_instrumentEnv = require("../instrumentations/worker/instrumentEnv.js");
// src/utils/instrumentContext.ts
const runtimeContexts = /* @__PURE__ */ new WeakMap();
/**
* Returns the runtime's own context for a copy that `instrumentContext` made, and the given context otherwise.
* Native constructors can reject a copy.
*/
function getRuntimeContext(ctx) {
	return runtimeContexts.get(ctx) ?? ctx;
}
/**
* Instruments an execution context or DurableObjectState with BugTrack tracing.
*
* Creates a copy of the context that:
* - Allows overriding of methods (e.g., waitUntil)
* - For DurableObjectState: instruments storage operations (get, put, delete, list, etc.)
*   to create BugTrack spans automatically
* - Instruments `exports` like `env`, so `fetch` calls to this Worker's own entrypoints carry
*   the trace headers
*
* @param ctx - The execution context or DurableObjectState to instrument
* @returns An instrumented copy of the context
*/
function instrumentContext(ctx) {
	if (!ctx) return ctx;
	const overrides = /* @__PURE__ */ new Map();
	const contextPrototype = Object.getPrototypeOf(ctx);
	const prototypeMethodNames = Object.getOwnPropertyNames(contextPrototype);
	const ownPropertyNames = Object.getOwnPropertyNames(ctx);
	const instrumented = /* @__PURE__ */ new Set(["constructor"]);
	const descriptors = {};
	for (const methodName of [...ownPropertyNames, ...prototypeMethodNames]) {
		if (instrumented.has(methodName) || typeof ctx[methodName] !== "function") continue;
		instrumented.add(methodName);
		descriptors[methodName] = makeOverridableDescriptor(overrides, ctx, methodName);
	}
	if ("storage" in ctx && ctx.storage) {
		const originalStorage = ctx.storage;
		const waitUntil = "waitUntil" in ctx && typeof ctx.waitUntil === "function" ? ctx.waitUntil.bind(ctx) : void 0;
		let instrumentedStorage;
		descriptors.storage = {
			configurable: true,
			enumerable: true,
			get: () => {
				if (!instrumentedStorage) instrumentedStorage = require_instrumentDurableObjectStorage.instrumentDurableObjectStorage(originalStorage, waitUntil);
				return instrumentedStorage;
			}
		};
		descriptors.originalStorage = {
			configurable: true,
			enumerable: false,
			get: () => originalStorage
		};
	}
	if ("exports" in ctx) {
		let instrumentedExports;
		descriptors.exports = {
			configurable: true,
			enumerable: true,
			get: () => instrumentedExports ?? (instrumentedExports = require_instrumentEnv.instrumentEnv(ctx.exports))
		};
	}
	const instrumentedContext = Object.create(ctx, descriptors);
	runtimeContexts.set(instrumentedContext, getRuntimeContext(ctx));
	return instrumentedContext;
}
/**
* Creates a property descriptor that allows overriding of a method on the given context object.
*
* This descriptor supports property overriding with functions only. It delegates method calls to
* the provided store if an override exists or to the original method on the context otherwise.
*
* @param {OverridesStore<ContextType>} store - The storage for overridden methods specific to the context type.
* @param {ContextType} ctx - The context object that contains the method to be overridden.
* @param {keyof ContextType} method - The method on the context object to create the overridable descriptor for.
* @return {PropertyDescriptor} A property descriptor enabling the overriding of the specified method.
*/
function makeOverridableDescriptor(store, ctx, method) {
	return {
		configurable: true,
		enumerable: true,
		set: (newValue) => {
			if (typeof newValue == "function") {
				store.set(method, newValue);
				return;
			}
			Reflect.set(ctx, method, newValue);
		},
		get: () => {
			if (store.has(method)) return store.get(method);
			const methodFunction = Reflect.get(ctx, method);
			if (typeof methodFunction !== "function") return methodFunction;
			return methodFunction.bind(ctx);
		}
	};
}
exports.getRuntimeContext = getRuntimeContext;
exports.instrumentContext = instrumentContext;

//# sourceMappingURL=instrumentContext.js.map