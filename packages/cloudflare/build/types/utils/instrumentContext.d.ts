import { type DurableObjectState, type ExecutionContext } from '@cloudflare/workers-types';
type ContextType = ExecutionContext | DurableObjectState;
/**
 * Returns the runtime's own context for a copy that `instrumentContext` made, and the given context otherwise.
 * Native constructors can reject a copy.
 */
export declare function getRuntimeContext<T extends ContextType>(ctx: T): T;
/**
 * Instruments an execution context or DurableObjectState with BugTrack tracing.
 *
 * Creates a copy of the context that:
 * - Allows overriding of methods (e.g., waitUntil)
 * - For DurableObjectState: instruments storage operations (get, put, delete, list, etc.)
 *   to create BugTrack spans automatically
 * - Instruments `exports` like `env`, so `fetch` calls to this Worker's own entrypoints carry
 *   the trace headers
 *
 * @param ctx - The execution context or DurableObjectState to instrument
 * @returns An instrumented copy of the context
 */
export declare function instrumentContext<T extends ContextType>(ctx: T): T;
export {};
//# sourceMappingURL=instrumentContext.d.ts.map