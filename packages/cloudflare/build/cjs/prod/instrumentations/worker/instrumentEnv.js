let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_server_utils = require("@bugtrack/server-utils");
const require_isBinding = require("../../utils/isBinding.js");
const require_instrumentD1 = require("./instrumentD1.js");
const require_rpcMeta = require("../../utils/rpcMeta.js");
const require_bindingPropagation = require("../../utils/bindingPropagation.js");
const require_instrumentDurableObjectNamespace = require("../instrumentDurableObjectNamespace.js");
const require_instrumentFetcher = require("./instrumentFetcher.js");
const require_instrumentKV = require("./instrumentKV.js");
const require_instrumentQueueProducer = require("./instrumentQueueProducer.js");
const require_instrumentR2 = require("./instrumentR2.js");
// src/instrumentations/worker/instrumentEnv.ts
function isProxyable(item) {
	return (0, _bugtrack_core.isObjectLike)(item) || typeof item === "function";
}
const instrumentedBindings = /* @__PURE__ */ new WeakMap();
/**
* Wraps the Cloudflare `env` object in a Proxy that detects binding types
* on property access and returns instrumented versions.
*
* Currently detects:
* - DurableObjectNamespace (via `idFromName` duck-typing)
* - Service bindings / JSRPC proxies
* - Queue producers (via `send` + `sendBatch` duck-typing)
* - Workers KV namespaces (via `get` + `put` + `list` + `getWithMetadata` duck-typing)
* - R2 Buckets (via `head` + `put` + `createMultipartUpload` duck-typing)
* - Workers AI (via `run` + `gateway` + `toMarkdown` duck-typing)
*
* `ctx.exports` is wrapped the same way, as its entries are bindings to this Worker's own exports.
*
* @param env - The Cloudflare env object to instrument
* @param options - Optional CloudflareOptions to control RPC and Queue trace propagation
*/
function instrumentEnv(env, options) {
	if (!env || typeof env !== "object") return env;
	const shouldPropagateRpcTrace = require_bindingPropagation.createRpcPropagationResolver(options);
	const shouldPropagateQueueTrace = require_bindingPropagation.createBindingPropagationResolver(options?.queueTracePropagationBindings);
	return new Proxy(env, { get(target, prop, receiver) {
		const item = Reflect.get(target, prop, receiver);
		if (!isProxyable(item)) return item;
		const cached = instrumentedBindings.get(item);
		if (cached) return cached;
		if (require_isBinding.isD1Database(item)) {
			const instrumented = require_instrumentD1.instrumentD1(item);
			instrumentedBindings.set(item, instrumented);
			return instrumented;
		}
		if (require_isBinding.isQueue(item)) {
			const bindingName = typeof prop === "string" ? prop : String(prop);
			const instrumented = require_instrumentQueueProducer.instrumentQueueProducer(item, bindingName, shouldPropagateQueueTrace(bindingName));
			instrumentedBindings.set(item, instrumented);
			return instrumented;
		}
		if (require_isBinding.isKVNamespace(item)) {
			const instrumented = require_instrumentKV.instrumentKV(item, typeof prop === "string" ? prop : String(prop));
			instrumentedBindings.set(item, instrumented);
			return instrumented;
		}
		if (require_isBinding.isR2Bucket(item)) {
			const instrumented = require_instrumentR2.instrumentR2Bucket(item, typeof prop === "string" ? prop : String(prop));
			instrumentedBindings.set(item, instrumented);
			return instrumented;
		}
		if (require_isBinding.isAiBinding(item)) {
			const instrumented = (0, _bugtrack_server_utils.instrumentWorkersAiClient)(item);
			instrumentedBindings.set(item, instrumented);
			return instrumented;
		}
		const propagateRpcTrace = shouldPropagateRpcTrace(String(prop));
		if (require_isBinding.isDurableObjectNamespace(item)) {
			const instrumented = require_instrumentDurableObjectNamespace.instrumentDurableObjectNamespace(item, propagateRpcTrace);
			instrumentedBindings.set(item, instrumented);
			return instrumented;
		}
		if (require_isBinding.isJSRPC(item)) {
			const instrumented = instrumentServiceStub(item, propagateRpcTrace);
			instrumentedBindings.set(item, instrumented);
			return instrumented;
		}
		return item;
	} });
}
function instrumentServiceStub(stub, propagateRpcTrace) {
	return new Proxy(stub, {
		get(target, p) {
			const value = Reflect.get(target, p);
			if (p === "fetch" && typeof value === "function") return require_instrumentFetcher.instrumentFetcher((...args) => Reflect.apply(value, target, args));
			if (p === "connect" && typeof value === "function") return (...args) => Reflect.apply(value, target, args);
			if (propagateRpcTrace && typeof value === "function" && typeof p === "string" && !require_instrumentDurableObjectNamespace.STUB_NON_RPC_METHODS.has(p)) return (...args) => Reflect.apply(value, target, require_rpcMeta.appendRpcMeta(args));
			return value;
		},
		apply(target, thisArg, args) {
			const result = Reflect.apply(target, thisArg, args);
			if (isProxyable(result)) {
				const fetch = Reflect.get(result, "fetch");
				if (typeof fetch === "function") Object.defineProperty(result, "fetch", {
					value: require_instrumentFetcher.instrumentFetcher((...fetchArgs) => Reflect.apply(fetch, result, fetchArgs)),
					configurable: true,
					writable: true
				});
			}
			return result;
		}
	});
}
exports.instrumentEnv = instrumentEnv;

//# sourceMappingURL=instrumentEnv.js.map