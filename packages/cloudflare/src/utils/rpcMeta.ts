import { getTraceData, isObjectLike, type SerializedTraceData } from '@bugtrack/core';

/**
 * Key used to identify BugTrack RPC metadata in a trailing argument.
 * This enables transparent trace propagation across Cloudflare Workers RPC
 * calls (Cap'n Proto), which have no native header/metadata support.
 */
const BUGTRACK_RPC_META_KEY = '__bugtrack_rpc_meta__';

interface BugTrackRpcMeta {
  __bugtrack_rpc_meta__: SerializedTraceData;
}

function isBugTrackRpcMeta(value: unknown): value is BugTrackRpcMeta {
  if (!isObjectLike(value) || !(BUGTRACK_RPC_META_KEY in value)) {
    return false;
  }
  return isObjectLike(value[BUGTRACK_RPC_META_KEY]);
}

/**
 * Appends BugTrack RPC metadata to an args array for trace propagation.
 * If no active trace exists, returns the original args unchanged.
 */
export function appendRpcMeta(args: unknown[]): unknown[] {
  const traceData = getTraceData();

  if (!traceData['bugtrack-trace']) {
    return args;
  }

  return [...args, { [BUGTRACK_RPC_META_KEY]: traceData }];
}

/**
 * Whether the trailing argument carries BugTrack RPC metadata.
 *
 * Separate from {@link extractRpcMeta} because the RPC method wrappers run this check on every
 * call — including the instance's own internal method calls, which never carry metadata — and
 * must not allocate on that path.
 */
export function hasRpcMeta(args: unknown[]): boolean {
  return args.length > 0 && isBugTrackRpcMeta(args[args.length - 1]);
}

/**
 * Extracts BugTrack RPC metadata from the trailing argument of an args array.
 * Returns cleaned args (without meta) and the extracted trace data if found.
 */
export function extractRpcMeta<T extends unknown[]>(
  args: T,
): {
  args: T;
  rpcMeta?: SerializedTraceData;
} {
  if (args.length === 0) {
    return { args };
  }

  const last = args[args.length - 1];
  if (isBugTrackRpcMeta(last)) {
    return {
      args: args.slice(0, -1) as T,
      rpcMeta: last.__bugtrack_rpc_meta__,
    };
  }

  return { args };
}
