import {
  RPC_METHOD,
  RPC_SYSTEM_NAME,
  BUGTRACK_OP,
  BUGTRACK_SEGMENT_NAME_SOURCE,
  TRPC_PROCEDURE_PATH,
  TRPC_PROCEDURE_TYPE,
  BUGTRACK_ORIGIN,
} from '@bugtrack/conventions/attributes';
import { RPC } from '@bugtrack/conventions/op';
import { getClient, withIsolationScope } from './currentScopes';
import { captureException } from './exports';
import { startSpanManual } from './tracing/trace';
import { normalize } from './utils/normalize';
import { setNormalizationDepthOverrideHint } from './utils/normalizationHints';

interface BugTrackTrpcMiddlewareOptions {
  /** Whether to include procedure inputs in reported events. Defaults to `false`. */
  attachRpcInput?: boolean;
  forceTransaction?: boolean;
}

export interface BugTrackTrpcMiddlewareArguments<T> {
  path?: unknown;
  type?: unknown;
  next: () => T;
  rawInput?: unknown;
  getRawInput?: () => Promise<unknown>;
}

const trpcMechanism = { handled: false, type: 'auto.rpc.trpc.middleware' };

function captureIfError(nextResult: unknown): void {
  // TODO: Set span status based on what TRPCError was encountered
  if (
    typeof nextResult === 'object' &&
    nextResult !== null &&
    'ok' in nextResult &&
    !nextResult.ok &&
    'error' in nextResult
  ) {
    captureException(nextResult.error, { mechanism: trpcMechanism });
  }
}

type BugTrackTrpcMiddleware<T> = T extends Promise<unknown> ? T : Promise<T>;

/**
 * BugTrack tRPC middleware that captures errors and creates spans for tRPC procedures.
 */
export function trpcMiddleware(options: BugTrackTrpcMiddlewareOptions = {}) {
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore
  return async function <T>(opts: BugTrackTrpcMiddlewareArguments<T>): BugTrackTrpcMiddleware<T> {
    const { path, type, next, rawInput, getRawInput } = opts;

    const client = getClient();
    const clientOptions = client?.getOptions();
    const dataCollection = client?.getDataCollectionOptions();

    const trpcContext: Record<string, unknown> = {
      procedure_path: path,
      procedure_type: type,
    };

    setNormalizationDepthOverrideHint(
      trpcContext,
      1 + // 1 for context.input + the normal normalization depth
        (clientOptions?.normalizeDepth ?? 5), // 5 is a sane depth
    );

    if (
      options.attachRpcInput !== undefined
        ? options.attachRpcInput
        : dataCollection?.httpBodies.includes('incomingRequest')
    ) {
      if (rawInput !== undefined) {
        trpcContext.input = normalize(rawInput);
      }

      if (getRawInput !== undefined && typeof getRawInput === 'function') {
        try {
          const rawRes = await getRawInput();

          trpcContext.input = normalize(rawRes);
        } catch {
          // noop
        }
      }
    }

    return withIsolationScope(scope => {
      scope.setContext('trpc', trpcContext);
      return startSpanManual(
        {
          name: `trpc/${path}`,
          attributes: {
            [BUGTRACK_OP]: RPC,
            [BUGTRACK_SEGMENT_NAME_SOURCE]: 'route',
            [BUGTRACK_ORIGIN]: 'auto.rpc.trpc',
            [RPC_SYSTEM_NAME]: 'trpc',
            [RPC_METHOD]: String(path),
            [TRPC_PROCEDURE_PATH]: String(path),
            [TRPC_PROCEDURE_TYPE]: String(type),
          },
          // oxlint-disable-next-line typescript/no-deprecated
          forceTransaction: !!options.forceTransaction,
        },
        async span => {
          try {
            const nextResult = await next();
            captureIfError(nextResult);
            span.end();
            return nextResult;
          } catch (e) {
            captureException(e, { mechanism: trpcMechanism });
            span.end();
            throw e;
          }
        },
      ) as BugTrackTrpcMiddleware<T>;
    });
  };
}
