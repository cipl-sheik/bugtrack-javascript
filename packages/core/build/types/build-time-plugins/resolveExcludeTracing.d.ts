import type { ExcludeTracingOptions } from './buildTimeOptionsBase';
/**
 * Resolves `bundleSizeOptimizations.excludeTracing` into whether tracing is excluded from the client and from the
 * server builds.
 *
 * @internal Only meant for BugTrack-internal SDK usage.
 * @hidden
 */
export declare function resolveExcludeTracing(excludeTracing: boolean | ExcludeTracingOptions | undefined): Required<ExcludeTracingOptions>;
//# sourceMappingURL=resolveExcludeTracing.d.ts.map