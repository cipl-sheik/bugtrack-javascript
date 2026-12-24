import type { Span } from '@bugtrack/core';
import { type PostgresConnectionContext } from '../postgresjs-wrapper';
export interface PostgresJsIntegrationOptions {
    /**
     * Only create spans when there's already an active parent span. Defaults to
     * `true`, matching the OTel `postgresJsIntegration`.
     */
    requireParentSpan?: boolean;
    /**
     * Hook to modify the query span before the query runs. Receives the span, the
     * sanitized SQL, and (when resolvable) the connection context.
     */
    requestHook?: (span: Span, sanitizedSqlQuery: string, postgresConnectionContext?: PostgresConnectionContext) => void;
}
/**
 * Adds tracing for queries made with postgres.js (`postgres` >=3.0.0). Version 3 requires the BugTrack runtime hook
 * (`--import`) or a BugTrack bundler plugin.
 */
export declare const postgresJsIntegration: (options?: PostgresJsIntegrationOptions | undefined) => import("@bugtrack/core").Integration & {
    name: "PostgresJs";
};
//# sourceMappingURL=index.d.ts.map