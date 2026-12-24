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
import * as realDc from 'node:diagnostics_channel';
import { type Ctx } from './orchestrion-deferred-queue';
export declare function tracingChannel<T = Ctx>(name: string): realDc.TracingChannel<T>;
export declare const channel: typeof realDc.channel;
export declare const subscribe: typeof realDc.subscribe;
export declare const unsubscribe: typeof realDc.unsubscribe;
declare const _default: {
    tracingChannel: typeof tracingChannel;
    channel: typeof realDc.channel;
    subscribe: typeof realDc.subscribe;
    unsubscribe: typeof realDc.unsubscribe;
};
export default _default;
//# sourceMappingURL=orchestrion-diagnostics-channel.d.ts.map