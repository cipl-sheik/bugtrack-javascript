import type { ExpressIntegrationOptions } from './types';
/**
 * Adds tracing for Express (`express` >=4 <6), so middleware and route handlers show up in traces and transactions are
 * named after the matched route. Use `setupExpressErrorHandler` to capture errors. Requires the BugTrack runtime hook
 * (`--import`) or a BugTrack bundler plugin.
 */
export declare const expressIntegration: (options?: ExpressIntegrationOptions | undefined) => import("@bugtrack/core").Integration & {
    name: "Express";
};
//# sourceMappingURL=index.d.ts.map