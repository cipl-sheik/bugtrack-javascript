import { captureException, withIsolationScope } from "@bugtrack/core";
import { flushAndDispose } from "../../flush.js";
import { ensureInstrumented } from "../../instrument.js";
import { getFinalOptions } from "../../options.js";
import { addCloudResourceContext } from "../../scope-utils.js";
import { init } from "../../sdk.js";
import { instrumentContext } from "../../utils/instrumentContext.js";
import { setInvocationState } from "../../utils/invocationContext.js";
import { instrumentEnv } from "./instrumentEnv.js";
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
	return withIsolationScope(async (isolationScope) => {
		const waitUntil = context.waitUntil.bind(context);
		setInvocationState(isolationScope, { ctx: context });
		const client = init({
			...options,
			ctx: context
		});
		isolationScope.setClient(client);
		addCloudResourceContext(isolationScope);
		try {
			return await fn();
		} catch (e) {
			captureException(e, { mechanism: {
				handled: false,
				type: MECHANISM_TYPES[method]
			} });
			throw e;
		} finally {
			waitUntil(flushAndDispose(client));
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
		handler[method] = ensureInstrumented(original, (original) => new Proxy(original, { apply(target, thisArg, args) {
			const [, env, ctx] = args;
			const context = instrumentContext(ctx);
			const options = getFinalOptions(optionsCallback(env), env);
			args[1] = instrumentEnv(env, options);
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
export { instrumentExportedHandlerTail, instrumentWorkerEntrypointTail };

//# sourceMappingURL=instrumentTail.js.map