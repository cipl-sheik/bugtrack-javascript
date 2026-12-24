import type { TypeSafeOptions } from '../ai/typesafe';
/**
 * Adds tracing for calls made with the TypeSafe SDK (`@typesafe-ai/sdk` >=0.5.0 <1). Requires the BugTrack runtime
 * hook (`--import`) or a BugTrack bundler plugin.
 */
export declare const typesafeIntegration: (options?: TypeSafeOptions | undefined) => import("@bugtrack/core").Integration & {
    name: "TypeSafe";
};
//# sourceMappingURL=typesafe.d.ts.map