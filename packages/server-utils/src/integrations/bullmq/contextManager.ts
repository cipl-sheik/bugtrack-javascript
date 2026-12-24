import type { Span } from '@opentelemetry/api';
import {
  extractTraceparentData,
  getActiveSpan,
  getCurrentScope,
  spanToTraceHeader,
  withActiveSpan,
  withIsolationScope,
} from '@bugtrack/core';
import type { ContextManager, BugTrackContext } from './types';

export class BugTrackBullMQContextManager implements ContextManager<BugTrackContext> {
  public active(): BugTrackContext {
    return {
      span: getActiveSpan(),
      scope: getCurrentScope(),
    };
  }

  public with<A extends (...args: unknown[]) => unknown>(context: BugTrackContext, fn: A): ReturnType<A> {
    if (context.span) {
      return withIsolationScope(() => {
        return withActiveSpan(context.span as Span, fn) as ReturnType<A>;
      });
    }
    return withIsolationScope(() => withActiveSpan(null, fn)) as ReturnType<A>;
  }

  /**
   * Returns a context without a span. BullMQ 6.3.11+ runs the stalled jobs checker in it, so the
   * checker does not stay attached to the span that was active when the worker started.
   */
  public root(): BugTrackContext {
    return {
      span: undefined,
      scope: getCurrentScope(),
    };
  }

  public getMetadata(context: BugTrackContext): string {
    if (context.span) {
      return spanToTraceHeader(context.span);
    }
    return '';
  }

  public fromMetadata(activeContext: BugTrackContext, metadata: string): BugTrackContext {
    const traceparent = extractTraceparentData(metadata);
    if (!traceparent?.traceId || !traceparent?.parentSpanId) {
      return activeContext;
    }

    return {
      ...activeContext,
      producerSpanContext: {
        traceId: traceparent.traceId,
        spanId: traceparent.parentSpanId,
        sampled: traceparent.parentSampled === true,
      },
    };
  }
}
