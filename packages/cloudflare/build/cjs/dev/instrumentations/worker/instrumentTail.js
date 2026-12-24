let _bugtrack_core = require("@bugtrack/core");
const require_flush = require("../../flush.js");
const require_instrument = require("../../instrument.js");
const require_options = require("../../options.js");
const require_scope_utils = require("../../scope-utils.js");
const require_sdk = require("../../sdk.js");
const require_instrumentContext = require("../../utils/instrumentContext.js");
const require_invocationContext = require("../../utils/invocationContext.js");
const require_instrumentEnv = require("./instrumentEnv.js");
// src/instrumentations/worker/instrumentTail.ts
const TAIL_METHODS = [
	"tail",
	"trace",
	"tailStream"
];
const MECHANISM_TYPES = {
	tail: "auto.faas.cloudflare.tail",
	trace: "auto.faas.cloudflare.trace",
	tailStream: "auto.faas.cloudflare.tail_stream"
};
/**
* Core tail handler logic - wraps execution with BugTrack instrumentation.
* Note: tail handlers don't create spans, just error capture.
*/
function wrapTailHandler(options, context, method, fn) {
	return (0, _bugtrack_core.withIsolationScope)(async (isolationScope) => {
		const waitUntil = context.waitUntil.bind(context);
		require_invocationContext.setInvocationState(isolationScope, { ctx: context });
		const client = require_sdk.init({
			...options,
			ctx: context
		});
		isolationScope.setClient(client);
		require_scope_utils.addCloudResourceContext(isolationScope);
		try {
			return await fn();
		} catch (e) {
			(0, _bugtrack_core.captureException)(e, { mechanism: {
				handled: false,
				type: MECHANISM_TYPES[method]
			} });
			throw e;
		} finally {
			waitUntil(require_flush.flushAndDispose(client));
		}
	});
}
/**
* workerd calls `tailStream()` once with the onset event, then calls the
* function or object methods it returns for each later batch of events.
* Each of those calls runs as its own invocation.
*/
function wrapTailStreamEventHandler(eventHandler, options, context) {
	const wrap = (fn, getThis) => new Proxy(fn, { apply(target, thisArg, args) {
		return wrapTailHandler(options, context, "tailStream", () => Reflect.apply(target, getThis(thisArg), args));
	} });
	if (typeof eventHandler === "function") return wrap(eventHandler, (thisArg) => thisArg);
	if (eventHandler && typeof eventHandler === "object") {
		const proxy = new Proxy(eventHandler, { get(target, prop) {
			const value = Reflect.get(target, prop, target);
			return typeof value === "function" ? wrap(value, (thisArg) => thisArg === proxy ? target : thisArg) : value;
		} });
		return proxy;
	}
	return eventHandler;
}
function runTailMethod(method, options, context, invoke) {
	if (method !== "tailStream") return wrapTailHandler(options, context, method, invoke);
	return wrapTailHandler(options, context, method, async () => wrapTailStreamEventHandler(await invoke(), options, context));
}
/**
* Instruments the `tail`, `trace` and `tailStream` handlers for
* ExportedHandler (env/ctx come from args).
*/
function instrumentExportedHandlerTail(handler, optionsCallback) {
	for (const method of TAIL_METHODS) {
		if (!(method in handler)) continue;
		const original = handler[method];
		if (typeof original !== "function") continue;
		handler[method] = require_instrument.ensureInstrumented(original, (original) => new Proxy(original, { apply(target, thisArg, args) {
			const [, env, ctx] = args;
			const context = require_instrumentContext.instrumentContext(ctx);
			const options = require_options.getFinalOptions(optionsCallback(env), env);
			args[1] = require_instrumentEnv.instrumentEnv(env, options);
			args[2] = context;
			return runTailMethod(method, options, context, () => target.apply(thisArg, args));
		} }));
	}
}
/**
* Instruments the `tail`, `trace` and `tailStream` methods for
* WorkerEntrypoint (options/context already available).
*/
function instrumentWorkerEntrypointTail(instance, options, context) {
	const methods = instance;
	for (const method of TAIL_METHODS) {
		const original = methods[method];
		if (!original) continue;
		methods[method] = new Proxy(original.bind(instance), { apply(target, thisArg, args) {
			return runTailMethod(method, options, context, () => Reflect.apply(target, thisArg, args));
		} });
	}
}
exports.instrumentExportedHandlerTail = instrumentExportedHandlerTail;
exports.instrumentWorkerEntrypointTail = instrumentWorkerEntrypointTail;

//# sourceMappingURL=instrumentTail.js.map