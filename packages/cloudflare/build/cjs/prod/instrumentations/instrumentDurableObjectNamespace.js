const require_isBinding = require("../utils/isBinding.js");
const require_rpcMeta = require("../utils/rpcMeta.js");
const require_instrumentFetcher = require("./worker/instrumentFetcher.js");
// src/instrumentations/instrumentDurableObjectNamespace.ts
const STUB_NON_RPC_METHODS = /* @__PURE__ */ new Set([
	"fetch",
	"connect",
	"dup"
]);
/**
* Instruments a DurableObjectNamespace binding to create spans for DO interactions.
*
* Wraps:
* - `namespace.get(id)` / `namespace.getByName(name)` with a span + instruments returned stub
* - `namespace.jurisdiction(name)` by instrumenting the returned namespace the same way
* - `namespace.idFromName(name)` / `namespace.idFromString(id)` / `namespace.newUniqueId()` with breadcrumbs
*
* @param namespace - The DurableObjectNamespace to instrument
* @param propagateRpcTrace - Whether RPC method calls on the returned stubs carry trace context
*/
function instrumentDurableObjectNamespace(namespace, propagateRpcTrace = false) {
	return new Proxy(namespace, { get(target, prop, _receiver) {
		const value = Reflect.get(target, prop);
		if (typeof value !== "function") return value;
		if (prop === "get" || prop === "getByName") return function(...args) {
			return instrumentDurableObjectStub(Reflect.apply(value, target, args), propagateRpcTrace);
		};
		if (prop === "jurisdiction") return function(...args) {
			return instrumentDurableObjectNamespace(Reflect.apply(value, target, args), propagateRpcTrace);
		};
		return value.bind(target);
	} });
}
/**
* Instruments a DurableObjectStub to create spans for outgoing fetch calls
* and propagate trace context across RPC calls.
*
* @param stub - The DurableObjectStub to instrument
* @param propagateRpcTrace - Whether RPC method calls carry trace context
*/
function instrumentDurableObjectStub(stub, propagateRpcTrace) {
	const isRpcStub = require_isBinding.isJSRPC(stub);
	if (isRpcStub && !propagateRpcTrace) {
		const fetch = Reflect.get(stub, "fetch");
		Object.defineProperty(stub, "fetch", {
			value: require_instrumentFetcher.instrumentFetcher((...args) => Reflect.apply(fetch, stub, args)),
			configurable: true,
			writable: true
		});
		return stub;
	}
	return new Proxy(stub, { get(target, prop) {
		const value = Reflect.get(target, prop);
		if (prop === "fetch" && typeof value === "function") return require_instrumentFetcher.instrumentFetcher((...args) => Reflect.apply(value, target, args));
		if (prop === "connect" && typeof value === "function") return (...args) => Reflect.apply(value, target, args);
		if (propagateRpcTrace && typeof value === "function" && typeof prop === "string" && !STUB_NON_RPC_METHODS.has(prop)) return (...args) => Reflect.apply(value, target, require_rpcMeta.appendRpcMeta(args));
		if (!isRpcStub && typeof value === "function") return (...args) => Reflect.apply(value, target, args);
		return value;
	} });
}
exports.STUB_NON_RPC_METHODS = STUB_NON_RPC_METHODS;
exports.instrumentDurableObjectNamespace = instrumentDurableObjectNamespace;

//# sourceMappingURL=instrumentDurableObjectNamespace.js.map