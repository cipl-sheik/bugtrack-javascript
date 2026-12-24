import { type SerializedTraceData } from '@bugtrack/core';
/**
 * Appends BugTrack RPC metadata to an args array for trace propagation.
 * If no active trace exists, returns the original args unchanged.
 */
export declare function appendRpcMeta(args: unknown[]): unknown[];
/**
 * Whether the trailing argument carries BugTrack RPC metadata.
 *
 * Separate from {@link extractRpcMeta} because the RPC method wrappers run this check on every
 * call — including the instance's own internal method calls, which never carry metadata — and
 * must not allocate on that path.
 */
export declare function hasRpcMeta(args: unknown[]): boolean;
/**
 * Extracts BugTrack RPC metadata from the trailing argument of an args array.
 * Returns cleaned args (without meta) and the extracted trace data if found.
 */
export declare function extractRpcMeta<T extends unknown[]>(args: T): {
    args: T;
    rpcMeta?: SerializedTraceData;
};
//# sourceMappingURL=rpcMeta.d.ts.map