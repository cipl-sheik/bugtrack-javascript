import type { MastraExporterOptions } from '../ai/mastra';
export interface MastraOptions extends MastraExporterOptions {
    /**
     * Construct a Mastra observability pipeline when the app has not configured one. Defaults to
     * `true`. Uses an `@mastra/observability` the app already has; the SDK never installs it.
     */
    bootstrapObservability?: boolean;
}
/**
 * Adds tracing for Mastra (`@mastra/core` >=1.63.2 <2) apps by sending Mastra's own AI tracing to BugTrack. Requires
 * the BugTrack runtime hook (`--import`) or a BugTrack bundler plugin.
 */
export declare const mastraIntegration: (options?: MastraOptions | undefined) => import("@bugtrack/core").Integration & {
    name: "Mastra";
};
//# sourceMappingURL=mastra.d.ts.map