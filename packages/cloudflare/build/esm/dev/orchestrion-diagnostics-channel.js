import * as realDc from "node:diagnostics_channel";
import { getDeferredEvents } from "./orchestrion-deferred-queue.js";
// src/orchestrion-diagnostics-channel.ts
/**
* A workerd-safe `diagnostics_channel` façade for the orchestrion EMIT side, and the
* `dcModule` target for the Cloudflare orchestrion build (see `vite/index.ts`): orchestrion's
* transformed code imports `tracingChannel` from here (its default export) instead of
* `node:diagnostics_channel`.
*
* On workerd, `channel.publish()` and `channel.runStores()` throw at module/global scope
* ("Disallowed operation called within global scope …"); only inside a request handler do they
* work. `subscribe` and channel creation are fine anywhere. Orchestrion's transformed code emits
* `start.runStores(...)` / `end.publish(...)` at each wrapped call site, so a library
* instantiated at module scope (`const app = new Hono()`) throws the moment it is wrapped — or,
* if no subscriber exists yet, is skipped by the wrapper's `if (!hasSubscribers) return
* __apm$traced()` short-circuit and never instrumented.
*
* This façade delegates to the real `node:diagnostics_channel` singletons — so subscribers, which
* keep subscribing through `node:diagnostics_channel`, are reached unchanged — and changes two
* things:
*
* 1. `hasSubscribers` always reports `true`, so the wrapper never short-circuits. On Cloudflare a
*    channel is only injected for an integration that is actually bundled, so the short-circuit
*    buys nothing — and disabling it is what lets the wrapper run (and reach us) at module scope,
*    before the per-request cached `init()` has subscribed.
* 2. When a delegated `publish`/`runStores` throws the global-scope error, the event is queued via
*    {@link deferChannelEvent} instead. `flushDeferredChannelEvents` (see
*    `./orchestrion-deferred-channels`), called at the top of the request handler after `init()`,
*    emits it via the real channel — now inside a request, where publish works.
*
* In a request handler nothing throws, so every call is a transparent pass-through to the real
* channel: lifecycle channels (spans, context binding) behave exactly as on Node.
*
* Transformed CommonJS packages (`express`, `mysql`) `require` this module, so a bundle takes its
* CommonJS build. That is why this module must not import `@bugtrack/core` at runtime: it would add the
* CommonJS build of `@bugtrack/core` next to the ES module build that the SDK already uses.
*/
const DEFERRED = Symbol("bugtrackOrchestrionDeferred");
/** workerd's global-scope guard is the only error we degrade on; anything else is a real fault. */
function isGlobalScopeError(error) {
	return error instanceof Error && /within global scope/.test(error.message);
}
/** Queue a channel event that could not be published now, at most once per context object. */
function deferChannelEvent(channel, ctx) {
	if (ctx[DEFERRED]) return;
	ctx[DEFERRED] = true;
	getDeferredEvents().push({
		channel,
		ctx,
		hadError: "error" in ctx
	});
}
const cache = /* @__PURE__ */ new Map();
function channelHasSubscribers(ch) {
	const value = ch.hasSubscribers;
	return typeof value === "function" ? Boolean(value.call(ch)) : Boolean(value);
}
function wrapSubChannel(tracing, real) {
	return {
		name: real.name,
		hasSubscribers() {
			return true;
		},
		publish(ctx) {
			const hadSubscribers = channelHasSubscribers(real);
			try {
				real.publish(ctx);
			} catch (error) {
				if (!isGlobalScopeError(error)) throw error;
				if (!hadSubscribers) deferChannelEvent(tracing, ctx);
			}
		},
		runStores(ctx, fn, ...rest) {
			try {
				return real.runStores(ctx, fn, ...rest);
			} catch (error) {
				if (!isGlobalScopeError(error)) throw error;
				return fn();
			}
		},
		subscribe: real.subscribe.bind(real),
		unsubscribe: real.unsubscribe.bind(real),
		bindStore: real.bindStore.bind(real),
		unbindStore: real.unbindStore.bind(real)
	};
}
function tracingChannel(name) {
	const cached = cache.get(name);
	if (cached) return cached;
	const real = realDc.tracingChannel(name);
	const facade = {
		start: wrapSubChannel(real, real.start),
		end: wrapSubChannel(real, real.end),
		asyncStart: wrapSubChannel(real, real.asyncStart),
		asyncEnd: wrapSubChannel(real, real.asyncEnd),
		error: wrapSubChannel(real, real.error),
		traceSync: real.traceSync.bind(real),
		tracePromise: real.tracePromise.bind(real),
		traceCallback: real.traceCallback.bind(real),
		subscribe: real.subscribe.bind(real),
		unsubscribe: real.unsubscribe.bind(real)
	};
	cache.set(name, facade);
	return facade;
}
const channel = realDc.channel;
const subscribe = realDc.subscribe;
const unsubscribe = realDc.unsubscribe;
var orchestrion_diagnostics_channel_default = {
	tracingChannel,
	channel,
	subscribe,
	unsubscribe
};
export { channel, orchestrion_diagnostics_channel_default as default, subscribe, tracingChannel, unsubscribe };

//# sourceMappingURL=orchestrion-diagnostics-channel.js.map