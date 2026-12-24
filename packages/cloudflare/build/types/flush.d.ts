import type { ExecutionContext } from '@cloudflare/workers-types';
import type { Client } from '@bugtrack/core';
import type { ExecutionContextCompat } from './executionContext';
type FlushLock = {
    readonly ready: Promise<void>;
    readonly finalize: () => Promise<void>;
};
/**
 * Returns the original (un-instrumented) waitUntil function for a context.
 * This should be used when calling waitUntil with flushAndDispose to avoid deadlock.
 *
 * The flush lock mechanism wraps context.waitUntil to track pending tasks.
 * If we call waitUntil(flushAndDispose(client)) through the instrumented version,
 * it creates a deadlock because:
 * 1. The instrumented waitUntil acquires the flush lock
 * 2. flushAndDispose calls client.flush() which waits for the lock to be released
 * 3. The lock won't be released until the waitUntil promise completes
 * 4. The waitUntil promise won't complete until flush() returns
 *
 * By using the original waitUntil for flush operations, we bypass this issue.
 */
export declare function getOriginalWaitUntil(context: ExecutionContextCompat): ExecutionContext['waitUntil'];
/**
 * Enhances the given execution context by wrapping its `waitUntil` method with a proxy
 * to monitor pending tasks, and provides a flusher function to ensure all tasks
 * have been completed before executing any subsequent logic.
 *
 * @param {ExecutionContext} context - The execution context to be enhanced. If no context is provided, the function returns undefined.
 * @return {FlushLock} Returns a flusher function if a valid context is provided, otherwise undefined.
 */
export declare function makeFlushLock(context: ExecutionContextCompat): FlushLock;
/**
 * Flushes the client and then disposes of it to allow garbage collection.
 * This should be called at the end of each request to prevent memory leaks.
 * Cached clients (`cacheClient`) are reused across invocations, so
 * they are flushed but not disposed.
 *
 * This function never rejects. On Workers, a rejected promise passed to
 * `ctx.waitUntil` marks the whole invocation as `outcome: exception` even when
 * the handler itself completed successfully. Since flush/dispose is internal
 * SDK housekeeping, a failure here must not fail the user's invocation.
 *
 * @param client - The CloudflareClient instance to flush and dispose
 * @param timeout - Timeout in milliseconds for the flush operation
 * @returns A promise that resolves when flush and dispose are complete
 */
export declare function flushAndDispose(client: Client | undefined, timeout?: number): Promise<void>;
export {};
//# sourceMappingURL=flush.d.ts.map