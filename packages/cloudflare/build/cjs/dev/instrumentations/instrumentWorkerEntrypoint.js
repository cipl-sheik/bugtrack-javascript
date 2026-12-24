let _bugtrack_conventions_op = require("@bugtrack/conventions/op");
const require_asyncContextStrategy = require("../utils/asyncContextStrategy.js");
const require_instrument = require("../instrument.js");
const require_options = require("../options.js");
const require_instrumentContext = require("../utils/instrumentContext.js");
const require_wrapMethodWithBugTrack = require("../wrapMethodWithBugTrack.js");
const require_instrumentEmail = require("./worker/instrumentEmail.js");
const require_instrumentEnv = require("./worker/instrumentEnv.js");
const require_instrumentFetch = require("./worker/instrumentFetch.js");
const require_instrumentQueue = require("./worker/instrumentQueue.js");
const require_instrumentScheduled = require("./worker/instrumentScheduled.js");
const require_instrumentTail = require("./worker/instrumentTail.js");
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
	if (prop === "email") return require_instrumentEmail.wrapWorkerEntrypointEmail(boundMethod, options, context);
	if (typeof prop !== "string" || RESERVED_METHODS.has(prop) || !isPrototypeMethod(instance, prop, method)) return boundMethod;
	return require_wrapMethodWithBugTrack.wrapMethodWithBugTrack({
		options,
		context,
		spanName: (rpcMeta) => rpcMeta ? prop : void 0,
		spanOp: _bugtrack_conventions_op.RPC,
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
	require_asyncContextStrategy.setAsyncLocalStorageAsyncContextStrategyForWorker();
	const InstrumentedClass = new Proxy(WorkerEntrypointClass, { construct(target, [ctx, env]) {
		const context = require_instrumentContext.instrumentContext(ctx);
		const options = require_options.getFinalOptions(optionsCallback(env), env);
		const instrumentedEnv = require_instrumentEnv.instrumentEnv(env, options);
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
		require_instrumentFetch.instrumentWorkerEntrypointFetch(entrypoint, options, context);
		require_instrumentScheduled.instrumentWorkerEntrypointScheduled(entrypoint, options, context);
		require_instrumentQueue.instrumentWorkerEntrypointQueue(entrypoint, options, context);
		require_instrumentTail.instrumentWorkerEntrypointTail(entrypoint, options, context);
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
	require_instrument.markAsInstrumented(InstrumentedClass);
	return InstrumentedClass;
}
exports.instrumentWorkerEntrypoint = instrumentWorkerEntrypoint;

//# sourceMappingURL=instrumentWorkerEntrypoint.js.map