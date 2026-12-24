import type { ExecutionContext } from '@cloudflare/workers-types';
import type { Scope } from '@bugtrack/core';
import type { ExecutionContextCompat } from '../executionContext';
/**
 * State owned by a single invocation (request, RPC call, cron, ...).
 *
 * A cached client (`cacheClient`) is shared by all invocations running in the same
 * isolate, so anything invocation-owned must not live on the client: two overlapping
 * requests would otherwise overwrite each other's state (e.g. the execution context
 * used to register eager flushes) and the earlier invocation's envelopes would be
 * suspended when the later invocation ends.
 *
 * The state rides on the invocation's forked isolation scope, which the async
 * context strategy (AsyncLocalStorage) hands back for exactly the async context that
 * owns the invocation — including detached continuations created inside it. It lives under
 * a symbol key in the scope's `refs`, so isolation scopes forked inside the invocation
 * (`withMonitor`, `withIsolationScope`) share it, and it stays out of serialized event data.
 */
export interface InvocationState {
    /**
     * The execution context of the invocation that owns this scope. Eager envelope
     * sends are registered with this context's `waitUntil`, so they are attributed to
     * the invocation that captured the data even when invocations overlap.
     */
    readonly ctx: ExecutionContextCompat | undefined;
    /**
     * Set on the client's `flush` hook, the invocation's natural flush point.
     * Captures before it are drained by that flush; captures after it (in
     * `waitUntil` work or detached continuations) have no later flush to ride and
     * are delivered eagerly.
     */
    flushPointReached?: boolean;
    /**
     * `ctx.waitUntil` resolved once for this invocation (see `getInvocationWaitUntil`).
     * `null` once resolved to "no usable waitUntil".
     */
    waitUntil?: ExecutionContext['waitUntil'] | null;
}
/**
 * Returns the invocation's original (un-instrumented) `waitUntil`, bound to its context,
 * resolving it on first use and caching it on the state. Reading `ctx.waitUntil` on a
 * native `ExecutionContext`/`DurableObjectState` goes through the runtime's property
 * getter every time; one read per invocation is enough.
 */
export declare function getInvocationWaitUntil(state: InvocationState): ExecutionContext['waitUntil'] | undefined;
/**
 * Attaches invocation state to a forked isolation scope. Only meaningful on a scope
 * that outlives nothing but this invocation — never attach to the default isolation
 * scope, which is shared by every invocation in the isolate.
 */
export declare function setInvocationState(scope: Scope, state: InvocationState): void;
/**
 * Returns the state of the invocation that owns the current async context, or
 * `undefined` outside any instrumented invocation (the default isolation scope is
 * shared, so state read from it could not be attributed to one invocation — and it
 * is never attached there in the first place).
 */
export declare function getInvocationState(): InvocationState | undefined;
//# sourceMappingURL=invocationContext.d.ts.map