import type { Scope } from '@bugtrack/core';
import type { Handler } from 'aws-lambda';
type HandlerEvent = Parameters<Handler<{
    headers?: Record<string, string>;
}>>[0];
type HandlerContext = Parameters<Handler>[1];
type TraceData = {
    'bugtrack-trace'?: string;
    baggage?: string;
};
/**
 * Marks an event as unhandled by adding a span processor to the passed scope.
 */
export declare function markEventUnhandled(scope: Scope, type: string): Scope;
/**
 * Extracts bugtrack trace data from the handler `context` if available and falls
 * back to the `event`.
 *
 * When instrumenting the Lambda function with BugTrack, the bugtrack trace data
 * is placed on `context.clientContext.custom`. Users are free to modify context
 * tho and provide this data via `event` or `context`.
 */
export declare function getAwsTraceData(event: HandlerEvent, context?: HandlerContext): TraceData;
export {};
//# sourceMappingURL=utils.d.ts.map