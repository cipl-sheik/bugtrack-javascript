import type { RawAttributes, Span } from '@bugtrack/core';
export declare const REQUEST_ROOT_SPAN_TYPES: Set<string>;
/**
 * Forks the isolation scope for the root spans Next.js starts per request, so that request-scoped data
 * (e.g. `normalizedRequest`, the user, tags) stays isolated per request.
 */
export declare function maybeForkIsolationScopeForRootSpan(span: Span, spanAttributes: RawAttributes<Record<string, unknown>> | undefined): void;
//# sourceMappingURL=forkIsolationScopeForRootSpan.d.ts.map