import type { DurableObjectStorage } from '@cloudflare/workers-types';
import type { SerializedTraceData } from '@bugtrack/core';
import type { CloudflareOptions } from './client';
/** Extended DurableObjectState with originalStorage exposed by instrumentContext */
export interface InstrumentedDurableObjectState extends DurableObjectState {
    originalStorage?: DurableObjectStorage;
}
type MethodWrapperOptions = {
    /**
     * The span name, or a resolver called with the RPC metadata of the current call.
     * Returning `undefined` skips the span and only captures errors.
     */
    spanName?: string | ((rpcMeta: SerializedTraceData | undefined) => string | undefined);
    spanOp?: string;
    options: CloudflareOptions;
    context: ExecutionContext | InstrumentedDurableObjectState;
    /**
     * If true, starts a fresh trace instead of inheriting from a parent trace.
     * Useful for scheduled/independent invocations like alarms.
     *
     * If true, it also stores the current span context and links to the previous invocation's span.
     * Uses Durable Object storage to persist the link. The link is set asynchronously via `span.addLinks()`
     * in a `waitUntil` to avoid blocking.
     *
     * @default false
     */
    startNewTrace?: boolean;
    /**
     * The trace origin identifying which instrumentation created the span, e.g. `auto.faas.cloudflare.durable_object`.
     * Used both as the span's `bugtrack.origin` attribute and as the `mechanism.type` for captured exceptions.
     */
    origin: string;
};
export type UncheckedMethod = (...args: any[]) => any;
type OriginalMethod = UncheckedMethod;
/**
 * Wraps a method with BugTrack error tracking and optional tracing.
 * Supports starting new traces and linking to previous invocations via Durable Object storage.
 *
 * @param wrapperOptions - The options for the wrapper.
 * @param handler - The method to wrap.
 * @param callback - The callback to call.
 * @param noMark - Whether to mark the method as instrumented.
 * @returns The wrapped method.
 */
export declare function wrapMethodWithBugTrack<T extends OriginalMethod>(wrapperOptions: MethodWrapperOptions, handler: T, callback?: (...args: Parameters<T>) => void, noMark?: true): T;
export {};
//# sourceMappingURL=wrapMethodWithBugTrack.d.ts.map