import type { Span, SpanAttributeValue } from '@bugtrack/core';
/**
 * Reads the request body from the first argument of `chat.send`. The SDK nests the body under `chatRequest`, next to
 * the request headers.
 */
export declare function getChatRequest(args: unknown[] | undefined): Record<string, unknown> | undefined;
/**
 * Reads the caller's signal from the SDK's request options. The SDK spreads `options` over `options.fetchOptions`, so
 * a top-level `signal` wins.
 */
export declare function getOpenRouterRequestSignal(requestOptions: unknown): AbortSignal | undefined;
/** Builds the span name. A request without a model leaves it out, as OpenRouter then picks the account default. */
export declare function getSpanName(operationName: string, attributes: Record<string, unknown>): string;
/** Request attributes known when the span starts. Request fields are camelCase, as the SDK takes them. */
export declare function extractRequestAttributes(request: Record<string, unknown> | undefined, operationName: string, recordInputs: boolean): Record<string, SpanAttributeValue>;
/** Records a chat completion as the SDK returns it, with camelCase fields. */
export declare function addResponseAttributes(span: Span, result: unknown, recordOutputs: boolean): void;
//# sourceMappingURL=utils.d.ts.map