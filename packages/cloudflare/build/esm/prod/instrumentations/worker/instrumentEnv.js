import { isObjectLike } from "@bugtrack/core";
import { instrumentWorkersAiClient } from "@bugtrack/server-utils";
import { isAiBinding, isD1Database, isDurableObjectNamespace, isJSRPC, isKVNamespace, isQueue, isR2Bucket } from "../../utils/isBinding.js";
import { instrumentD1 } from "./instrumentD1.js";
import { appendRpcMeta } from "../../utils/rpcMeta.js";
import { createBindingPropagationResolver, createRpcPropagationResolver } from "../../utils/bindingPropagation.js";
import { STUB_NON_RPC_METHODS, instrumentDurableObjectNamespace } from "../instrumentDurableObjectNamespace.js";
import { instrumentFetcher } from "./instrumentFetcher.js";
import { instrumentKV } from "./instrumentKV.js";
import { instrumentQueueProducer } from "./instrumentQueueProducer.js";
import { instrumentR2Bucket } from "./instrumentR2.js";
// src/instrumentations/worker/instrumentEnv.ts
function isProxyable(item) {
	return isObjectLike(item) || typeof item === "function";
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
	const shouldPropagateRpcTrace = createRpcPropagationResolver(options);
	const shouldPropagateQueueTrace = createBindingPropagationResolver(options?.queueTracePropagationBindings);
	return new Proxy(env, { get(target, prop, receiver) {
		const item = Reflect.get(target, prop, receiver);
		if (!isProxyable(item)) return item;
		const cached = instrumentedBindings.get(item);
		if (cached) return cached;
		if (isD1Database(item)) {
			const instrumented = instrumentD1(item);
			instrumentedBindings.set(item, instrumented);
			return instrumented;
		}
		if (isQueue(item)) {
			const bindingName = typeof prop === "string" ? prop : String(prop);
			const instrumented = instrumentQueueProducer(item, bindingName, shouldPropagateQueueTrace(bindingName));
			instrumentedBindings.set(item, instrumented);
			return instrumented;
		}
		if (isKVNamespace(item)) {
			const instrumented = instrumentKV(item, typeof prop === "string" ? prop : String(prop));
			instrumentedBindings.set(item, instrumented);
			return instrumented;
		}
		if (isR2Bucket(item)) {
			const instrumented = instrumentR2Bucket(item, typeof prop === "string" ? prop : String(prop));
			instrumentedBindings.set(item, instrumented);
			return instrumented;
		}
		if (isAiBinding(item)) {
			const instrumented = instrumentWorkersAiClient(item);
			instrumentedBindings.set(item, instrumented);
			return instrumented;
		}
		const propagateRpcTrace = shouldPropagateRpcTrace(String(prop));
		if (isDurableObjectNamespace(item)) {
			const instrumented = instrumentDurableObjectNamespace(item, propagateRpcTrace);
			instrumentedBindings.set(item, instrumented);
			return instrumented;
		}
		if (isJSRPC(item)) {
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
			if (p === "fetch" && typeof value === "function") return instrumentFetcher((...args) => Reflect.apply(value, target, args));
			if (p === "connect" && typeof value === "function") return (...args) => Reflect.apply(value, target, args);
			if (propagateRpcTrace && typeof value === "function" && typeof p === "string" && !STUB_NON_RPC_METHODS.has(p)) return (...args) => Reflect.apply(value, target, appendRpcMeta(args));
			return value;
		},
		apply(target, thisArg, args) {
			const result = Reflect.apply(target, thisArg, args);
			if (isProxyable(result)) {
				const fetch = Reflect.get(result, "fetch");
				if (typeof fetch === "function") Object.defineProperty(result, "fetch", {
					value: instrumentFetcher((...fetchArgs) => Reflect.apply(fetch, result, fetchArgs)),
					configurable: true,
					writable: true
				});
			}
			return result;
		}
	});
}
export { instrumentEnv };

//# sourceMappingURL=instrumentEnv.js.map