import type { DurableObject } from 'cloudflare:workers';
import type { CloudflareOptions } from './client';
import type { DefaultEnv, ResolveEnv, StrictCloudflareOptions } from './types';
/**
 * The instrumented context passed between the shared construction helpers.
 *
 * This is intentionally `any` rather than `ReturnType<typeof instrumentContext<DurableObjectState>>`.
 * A concrete `DurableObjectState` here forces `tsc` to structurally relate its `storage: SqlStorage`
 * graph against the `ExecutionContext | InstrumentedDurableObjectState` parameter of
 * `wrapMethodWithBugTrack`, while the RPC-branded `DurableObject` from `cloudflare:workers` is also in
 * scope. That union comparison explodes (1296×1296) and hangs the type build. The original inline
 * implementation avoided this only incidentally, because `ctx` reached it as `any` through the Proxy
 * `construct` trap. Keeping the shared context `any` preserves that behavior.
 */
type InstrumentedDurableObjectContext = any;
/**
 * Constructs a Durable Object instance and instruments its built-in handler methods
 * (`fetch`, `alarm`, `webSocketMessage`, `webSocketClose`, `webSocketError`).
 *
 * This is the shared construction path used by both {@link instrumentDurableObjectWithBugTrack}
 * and {@link instrumentAgentWithBugTrack}. It intentionally does NOT apply the RPC prototype-method
 * instrumentation — callers apply that last via {@link finalizeWithRpcInstrumentation}, after any
 * additional per-instance instrumentation has been layered onto the returned object.
 *
 * @internal
 */
export declare function constructInstrumentedDurableObject<E, T extends DurableObject<E>>(target: new (state: DurableObjectState, env: E) => T, ctx: DurableObjectState, env: E, newTarget: NewableFunction, optionsCallback: (env: E) => CloudflareOptions, beforeConstruction?: (prototype: object) => void): {
    obj: T;
    options: CloudflareOptions;
    context: InstrumentedDurableObjectContext;
    frameworkManagedMethods: ReadonlySet<string>;
};
/**
 * Instruments a constructed Durable Object's RPC methods.
 *
 * RPC methods are wrapped on the prototype because Cloudflare dispatches them with the Durable
 * Object instance as the receiver. This preserves native private-field access and keeps the methods
 * visible to Cloudflare's RPC dispatcher. Built-in handlers, Agent handlers, and methods managed by
 * another framework are left untouched.
 *
 * Call this after all per-instance instrumentation has been applied.
 *
 * @param obj The constructed Durable Object instance.
 * @param options The resolved SDK options for this instance.
 * @param context The instrumented execution context for this instance.
 * @param excludedMethods Method names owned by another framework and therefore not safe to wrap.
 * @returns The same Durable Object instance, with eligible prototype methods instrumented.
 * @internal
 */
export declare function finalizeWithRpcInstrumentation<T extends object>(obj: T, options: CloudflareOptions, context: InstrumentedDurableObjectContext, excludedMethods?: ReadonlySet<string>): T;
/**
 * Instruments a Durable Object class to capture errors and performance data.
 *
 * Instruments the following methods by default:
 * - fetch
 * - alarm
 * - webSocketMessage
 * - webSocketClose
 * - webSocketError
 *
 * RPC methods (prototype methods) are instrumented too: an incoming trace continues into them, and
 * errors, logs and metrics are captured whether or not the caller propagates a trace.
 *
 * @param optionsCallback Function that returns the options for the SDK initialization.
 * @param DurableObjectClass The Durable Object class to instrument.
 * @returns The instrumented Durable Object class.
 *
 * @example
 * ```ts
 * class MyDurableObjectBase extends DurableObject {
 *   constructor(ctx: DurableObjectState, env: Env) {
 *     super(ctx, env);
 *   }
 * }
 *
 * export const MyDurableObject = instrumentDurableObjectWithBugTrack(
 *   env => ({
 *     dsn: env.BUGTRACK_DSN,
 *     tracesSampleRate: 1.0,
 *   }),
 *   MyDurableObjectBase,
 * );
 * ```
 */
export declare function instrumentDurableObjectWithBugTrack<Env = DefaultEnv, T extends DurableObject<any> = DurableObject<Env>, C extends new (state: DurableObjectState, env: any) => T = new (state: DurableObjectState, env: any) => T, O = unknown>(optionsCallback: (env: ResolveEnv<C, Env>) => StrictCloudflareOptions<O>, DurableObjectClass: C): C;
/**
 * Instruments a Cloudflare [`agents`](https://www.npmjs.com/package/agents) Agent class with BugTrack.
 *
 * An `Agent` is a Durable Object under the hood, so this applies the same instrumentation as
 * {@link instrumentDurableObjectWithBugTrack} (request transactions, `alarm`, WebSocket handlers, RPC
 * trace propagation, SQL spans) and additionally captures Agent-specific telemetry via
 * `instrumentCloudflareAgent`:
 *
 * - **Callable RPC spans** — a span (op `rpc`) for each `@callable()` method invoked over WebSocket.
 * - **Breadcrumbs** — for every Agent observability event (`rpc`, `state:update`, `connect`,
 *   `disconnect`, `schedule:*`, `queue:*`, `workflow:*`, `email:*`, `mcp:*`, ...).
 *
 * Cloudflare Workers cannot auto-instrument, so the Agent class must be wrapped manually.
 *
 * @param optionsCallback Function that returns the options for the SDK initialization.
 * @param AgentClass The Agent class to instrument.
 * @returns The instrumented Agent class.
 *
 * @example
 * ```ts
 * import { Agent, callable, routeAgentRequest } from 'agents';
 * import * as BugTrack from '@bugtrack/cloudflare';
 *
 * class MyAgentBase extends Agent<Env> {
 *   @callable()
 *   async greet(name: string): Promise<string> {
 *     return `Hello, ${name}!`;
 *   }
 * }
 *
 * export const MyAgent = BugTrack.instrumentAgentWithBugTrack(
 *   env => ({
 *     dsn: env.BUGTRACK_DSN,
 *     tracesSampleRate: 1.0,
 *   }),
 *   MyAgentBase,
 * );
 * ```
 */
export declare function instrumentAgentWithBugTrack<Env = DefaultEnv, T extends DurableObject<any> = DurableObject<Env>, C extends new (state: DurableObjectState, env: any) => T = new (state: DurableObjectState, env: any) => T, O = unknown>(optionsCallback: (env: ResolveEnv<C, Env>) => StrictCloudflareOptions<O>, AgentClass: C): C;
export {};
//# sourceMappingURL=durableobject.d.ts.map