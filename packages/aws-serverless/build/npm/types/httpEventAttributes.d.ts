import type { Client, SpanAttributes } from '@bugtrack/core';
/**
 * Builds the request attributes `http.server` spans have for invocations triggered by an HTTP event
 * (Lambda Function URLs, API Gateway REST and HTTP APIs, ALB).
 */
export declare function getHttpRequestAttributes(event: unknown, client: Client | undefined): SpanAttributes;
/**
 * Builds the response attributes for an invocation triggered by an HTTP event, based on what the handler returned.
 */
export declare function getHttpResponseAttributes(event: unknown, result: unknown): SpanAttributes;
//# sourceMappingURL=httpEventAttributes.d.ts.map