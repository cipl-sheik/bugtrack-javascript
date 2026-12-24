import { RPC } from "@bugtrack/conventions/op";
import { setAsyncLocalStorageAsyncContextStrategyForWorker } from "../utils/asyncContextStrategy.js";
import { markAsInstrumented } from "../instrument.js";
import { getFinalOptions } from "../options.js";
import { instrumentContext } from "../utils/instrumentContext.js";
import { wrapMethodWithBugTrack } from "../wrapMethodWithBugTrack.js";
import { wrapWorkerEntrypointEmail } from "./worker/instrumentEmail.js";
import { instrumentEnv } from "./worker/instrumentEnv.js";
import { instrumentWorkerEntrypointFetch } from "./worker/instrumentFetch.js";
import { instrumentWorkerEntrypointQueue } from "./worker/instrumentQueue.js";
import { instrumentWorkerEntrypointScheduled } from "./worker/instrumentScheduled.js";
import { instrumentWorkerEntrypointTail } from "./worker/instrumentTail.js";
// src/instrumentations/instrumentWorkerEntrypoint.ts
const WORKER_ENTRYPOINT_ORIGIN = "auto.faas.cloudflare.worker_entrypoint";
const RESERVED_METHODS = /* @__PURE__ */ new Set([
	"connect",
	"constructor",
	"dup",
	"email",
	"fetch",
	"queue",
	"scheduled",
	"tail",
	"tailStream",
	"test",
	"trace"
]);
function isPrototypeMethod(instance, prop, method) {
	let prototype = Object.getPrototypeOf(instance);
	while (prototype && prototype !== Object.prototype) {
		const descriptor = Object.getOwnPropertyDescriptor(prototype, prop);
		if (descriptor) return descriptor.value === method;
		prototype = Object.getPrototypeOf(prototype);
	}
	return false;
}
function bindToInstance(instance, proxy, method) {
	return new Proxy(method, { apply(target, thisArg, args) {
		return Reflect.apply(target, thisArg === proxy ? instance : thisArg, args);
	} });
}
function instrumentMethod(instance, proxy, prop, method, options, context) {
	const ownDescriptor = Object.getOwnPropertyDescriptor(instance, prop);
	if (ownDescriptor && "value" in ownDescriptor && !ownDescriptor.configurable && !ownDescriptor.writable) return method;
	const boundMethod = bindToInstance(instance, proxy, method);
	if (prop === "email") return wrapWorkerEntrypointEmail(boundMethod, options, context);
	if (typeof prop !== "string" || RESERVED_METHODS.has(prop) || !isPrototypeMethod(instance, prop, method)) return boundMethod;
	return wrapMethodWithBugTrack({
		options,
		context,
		spanName: (rpcMeta) => rpcMeta ? prop : void 0,
		spanOp: RPC,
		origin: WORKER_ENTRYPOINT_ORIGIN
	}, boundMethod, void 0, true);
}
/**
* Instruments a WorkerEntrypoint class to capture errors and performance data.
*
* Instruments the following methods (same as `withBugTrack` for ExportedHandler):
* - fetch (HTTP requests)
* - scheduled (cron triggers)
* - queue (queue consumers)
* - email (email handlers)
* - tail (tail workers)
*
* as well as any other public RPC methods on the WorkerEntrypoint instance.
*
* @param optionsCallback Function that returns the options for the SDK initialization.
* @param WorkerEntrypointClass The WorkerEntrypoint class to instrument.
* @returns The instrumented WorkerEntrypoint class.
*
* @example
* ```ts
* class MyWorkerBase extends WorkerEntrypoint<Env> {
*   async fetch(request: Request): Promise<Response> {
*     return new Response('Hello World!');
*   }
*
*   async myRpcMethod(arg: string): Promise<string> {
*     return `Hello ${arg}!`;
*   }
* }
*
* export default instrumentWorkerEntrypoint(
*   env => ({
*     dsn: env.BUGTRACK_DSN,
*     tracesSampleRate: 1.0,
*   }),
*   MyWorkerBase,
* );
* ```
*/
function instrumentWorkerEntrypoint(optionsCallback, WorkerEntrypointClass) {
	setAsyncLocalStorageAsyncContextStrategyForWorker();
	const InstrumentedClass = new Proxy(WorkerEntrypointClass, { construct(target, [ctx, env]) {
		const context = instrumentContext(ctx);
		const options = getFinalOptions(optionsCallback(env), env);
		const instrumentedEnv = instrumentEnv(env, options);
		const obj = new target(context, instrumentedEnv);
		if ("ctx" in obj) Object.defineProperty(obj, "ctx", {
			value: context,
			writable: true,
			enumerable: true,
			configurable: true
		});
		if ("env" in obj) Object.defineProperty(obj, "env", {
			value: instrumentedEnv,
			writable: true,
			enumerable: true,
			configurable: true
		});
		Object.defineProperty(obj, "__BUGTRACK_CONTEXT__", {
			value: context,
			enumerable: false,
			writable: false,
			configurable: false
		});
		Object.defineProperty(obj, "__BUGTRACK_OPTIONS__", {
			value: options,
			enumerable: false,
			writable: false,
			configurable: false
		});
		const entrypoint = obj;
		instrumentWorkerEntrypointFetch(entrypoint, options, context);
		instrumentWorkerEntrypointScheduled(entrypoint, options, context);
		instrumentWorkerEntrypointQueue(entrypoint, options, context);
		instrumentWorkerEntrypointTail(entrypoint, options, context);
		const methodCache = /* @__PURE__ */ new Map();
		const proxy = new Proxy(obj, { get(instance, prop) {
			const value = Reflect.get(instance, prop, instance);
			if (typeof value !== "function") return value;
			const method = value;
			const cached = methodCache.get(prop);
			if (cached?.source === method) return cached.wrapped;
			const wrapped = instrumentMethod(instance, proxy, prop, method, options, context);
			methodCache.set(prop, {
				source: method,
				wrapped
			});
			return wrapped;
		} });
		return proxy;
	} });
	markAsInstrumented(InstrumentedClass);
	return InstrumentedClass;
}
export { instrumentWorkerEntrypoint };

//# sourceMappingURL=instrumentWorkerEntrypoint.js.map