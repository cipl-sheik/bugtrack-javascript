import type { SpanAttributes } from '@bugtrack/core';
import type { AnyFn } from './helpers';
/** Span options for the `Create Nest App` (app_creation, `function` op) span. */
export declare function getAppCreationSpanOptions(moduleVersion?: string, moduleName?: string): {
    name: string;
    attributes: SpanAttributes;
};
/**
 * Wrap the route-handler callback so each invocation opens the request-handler
 * (`handler` op) span. Preserve the original `.name`, reflect-metadata, and own
 * properties so NestJS reflection and other decorators are unaffected.
 */
export declare function wrapRouteHandler(callback: AnyFn, moduleVersion?: string): AnyFn;
/**
 * Wrap the per-request handler that `RouterExecutionContext.create` returns so
 * each request opens the request-context (`function` op) span (REQUEST_CONTEXT),
 * carrying controller/callback names plus the per-request http.* attributes.
 */
export declare function wrapRequestContextHandler(handler: AnyFn, instanceName: string, callbackName: string, moduleVersion?: string): AnyFn;
//# sourceMappingURL=wrap-route.d.ts.map