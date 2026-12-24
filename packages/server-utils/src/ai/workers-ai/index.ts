import { BUGTRACK_OP } from '@bugtrack/conventions/attributes';
import { getClient, hasSpanStreamingEnabled, startSpan, startSpanManual } from '@bugtrack/core';
import type { Span } from '@bugtrack/core';
import { getErrorStatus, getRequestSignal, isReadableStream, resolveGenAiCallRecording } from '../core/utils';
import { runGenAiSpanEnd, runGenAiSpanStart } from '../core/span-hooks';
import { shouldSkipAiProviderSpan } from '../pi-ai/providers';
import { WORKERS_AI_INTEGRATION_NAME } from './constants';
import { instrumentWorkersAiStream } from './streaming';
import type { WorkersAiCallInfo, WorkersAiOptions } from './types';
import {
  addRequestAttributes,
  addResponseAttributes,
  extractRequestAttributes,
  getOperationName,
  WORKERS_AI_OPERATION_SPAN_OPS,
} from './utils';

const originalClients = new WeakMap<object, object>();

/**
 * Wrap the `run` method of the Workers AI binding with BugTrack tracing.
 */
function instrumentRun(
  originalRun: (...args: unknown[]) => Promise<unknown>,
  context: unknown,
  options: WorkersAiOptions,
): (...args: unknown[]) => Promise<unknown> {
  return function instrumentedRun(...args: unknown[]): Promise<unknown> {
    if (shouldSkipAiProviderSpan(WORKERS_AI_INTEGRATION_NAME)) {
      return originalRun.apply(context, args);
    }

    const [model, inputs, runOptions] = args as [unknown, unknown, Record<string, unknown> | undefined];

    const operationName = getOperationName(model, inputs);
    const call: WorkersAiCallInfo = { operation: operationName, model, inputs, options: runOptions };
    const { recordInputs, recordOutputs } = resolveGenAiCallRecording(options, call);
    const requestAttributes = extractRequestAttributes(model, inputs, operationName);
    const modelName = typeof model === 'string' && model ? model : 'unknown';
    const abortSignal = getRequestSignal(runOptions);
    const client = getClient();

    const isStreamRequested =
      !!inputs && typeof inputs === 'object' && (inputs as { stream?: unknown }).stream === true;
    const returnsRawResponse =
      !!runOptions &&
      typeof runOptions === 'object' &&
      (runOptions.returnRawResponse === true || runOptions.websocket === true);

    const spanConfig = {
      // With span streaming, omit the `'unknown'` model sentinel so the name stays low-cardinality.
      name:
        modelName !== 'unknown' || !(client && hasSpanStreamingEnabled(client))
          ? `${operationName} ${modelName}`
          : operationName,
      attributes: {
        [BUGTRACK_OP]: WORKERS_AI_OPERATION_SPAN_OPS[operationName],
        ...requestAttributes,
      },
    };

    if (isStreamRequested && !returnsRawResponse) {
      return startSpanManual(spanConfig, (span: Span) => {
        // `startSpanManual` does not auto-end the span, so we must end it on every exit path,
        // including a synchronous throw from `run`.
        const handleError = (error: unknown): never => {
          span.setStatus(getErrorStatus(abortSignal));
          runGenAiSpanEnd(options, span, call, { error });
          span.end();
          throw error;
        };

        let originalResult: Promise<unknown>;

        try {
          originalResult = originalRun.apply(context, args) as Promise<unknown>;
        } catch (error) {
          return handleError(error);
        }

        if (recordInputs) {
          addRequestAttributes(span, inputs, operationName);
        }
        runGenAiSpanStart(options, span, call);

        return originalResult.then(result => {
          if (isReadableStream<Uint8Array>(result)) {
            return instrumentWorkersAiStream(result, span, recordOutputs, abortSignal, streamResult =>
              runGenAiSpanEnd(options, span, call, streamResult),
            );
          }

          // The model did not actually return a stream — finalize the span eagerly.
          addResponseAttributes(span, result, recordOutputs, operationName);
          runGenAiSpanEnd(options, span, call, { response: result });
          span.end();
          return result;
        }, handleError);
      });
    }

    return startSpan(spanConfig, (span: Span) => {
      const originalResult = originalRun.apply(context, args) as Promise<unknown>;

      if (recordInputs) {
        addRequestAttributes(span, inputs, operationName);
      }
      runGenAiSpanStart(options, span, call);

      return originalResult.then(
        result => {
          if (!returnsRawResponse) {
            addResponseAttributes(span, result, recordOutputs, operationName);
          }
          runGenAiSpanEnd(options, span, call, { response: result });
          return result;
        },
        error => {
          span.setStatus(getErrorStatus(abortSignal));
          runGenAiSpanEnd(options, span, call, { error });
          throw error;
        },
      );
    });
  };
}

/**
 * Instrument a Cloudflare Workers AI binding (`env.AI`) with BugTrack tracing.
 *
 * This wraps the binding's `run` method to create `gen_ai` spans following the
 * BugTrack AI Agents conventions. All other methods are passed through untouched.
 *
 * In `@bugtrack/cloudflare`, the `env.AI` binding is instrumented automatically —
 * wrapping manually is only needed to pass custom options.
 *
 * @example
 * ```javascript
 * const ai = BugTrack.instrumentWorkersAiClient(env.AI, { recordInputs: true, recordOutputs: true });
 * const result = await ai.run('@cf/meta/llama-3.1-8b-instruct', { prompt: 'Hello' });
 * ```
 */
export function instrumentWorkersAiClient<T extends object>(client: T, options?: WorkersAiOptions): T {
  // `@bugtrack/cloudflare` already wraps `env.AI`. Wrapping that proxy again would nest a second span
  // that ignores these options, so wrap the original binding instead.
  const original = (originalClients.get(client) ?? client) as T;

  const instrumented = new Proxy(original, {
    get(target: object, prop: string | symbol, receiver: unknown): unknown {
      const value = Reflect.get(target, prop, receiver);

      if (prop === 'run' && typeof value === 'function') {
        return instrumentRun(value as (...args: unknown[]) => Promise<unknown>, target, options ?? {});
      }

      // Bind passed-through functions to the original target to preserve `this` (e.g. private fields).
      return typeof value === 'function' ? (value as (...args: unknown[]) => unknown).bind(target) : value;
    },
  }) as T;

  originalClients.set(instrumented, original);
  return instrumented;
}
