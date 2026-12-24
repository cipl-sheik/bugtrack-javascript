export interface KoaIntegrationOptions {
    /** Ignore layers of the specified types (`'middleware'` and/or `'router'`). */
    ignoreLayersType?: Array<'middleware' | 'router'>;
}
/**
 * Adds tracing for Koa (`koa` >=2 <4) middleware and routes. Requires the BugTrack runtime hook (`--import`) or a BugTrack
 * bundler plugin.
 */
export declare const koaIntegration: (options?: KoaIntegrationOptions | undefined) => import("@bugtrack/core").Integration & {
    name: "Koa";
};
//# sourceMappingURL=index.d.ts.map