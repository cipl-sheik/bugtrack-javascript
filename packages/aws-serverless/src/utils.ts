import type { Scope } from '@bugtrack/core';
import { addExceptionMechanism, isString } from '@bugtrack/core';
import type { Handler } from 'aws-lambda';

type HandlerEvent = Parameters<Handler<{ headers?: Record<string, string> }>>[0];
type HandlerContext = Parameters<Handler>[1];

type TraceData = {
  'bugtrack-trace'?: string;
  baggage?: string;
};

/**
 * Marks an event as unhandled by adding a span processor to the passed scope.
 */
export function markEventUnhandled(scope: Scope, type: string): Scope {
  scope.addEventProcessor(event => {
    addExceptionMechanism(event, { handled: false, type });
    return event;
  });

  return scope;
}

/**
 * Extracts bugtrack trace data from the handler `context` if available and falls
 * back to the `event`.
 *
 * When instrumenting the Lambda function with BugTrack, the bugtrack trace data
 * is placed on `context.clientContext.custom`. Users are free to modify context
 * tho and provide this data via `event` or `context`.
 */
export function getAwsTraceData(event: HandlerEvent, context?: HandlerContext): TraceData {
  const headers = event.headers || {};

  const traceData: TraceData = {
    'bugtrack-trace': headers['bugtrack-trace'],
    baggage: headers.baggage,
  };

  if (context?.clientContext?.custom) {
    const customContext: Record<string, unknown> = context.clientContext.custom;
    const bugtrackTrace = isString(customContext['bugtrack-trace']) ? customContext['bugtrack-trace'] : undefined;

    if (bugtrackTrace) {
      traceData['bugtrack-trace'] = bugtrackTrace;
      traceData.baggage = isString(customContext.baggage) ? customContext.baggage : undefined;
    }
  }

  return traceData;
}
