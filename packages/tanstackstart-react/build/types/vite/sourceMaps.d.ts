import type { Plugin, UserConfig } from 'vite';
import type { BugTrackTanstackStartOptions } from './bugtrackTanstackStart';
/**
 * Makes source paths relative to the project root and removes TanStack's split queries, so that client and server
 * frames show the path of the source file, such as `src/routes/index.tsx`.
 *
 * Paths in a source map are relative to the map's directory, which the default hook ignores.
 *
 * @internal Only exported for testing.
 */
export declare function rewriteTanstackStartSource(source: string, _map: unknown, context?: {
    mapDir: string;
}): string;
/** Shared by the source map plugins of one build. */
export type SourceMapState = {
    /** The SDK set the top-level `build.sourcemap` to `'hidden'`. */
    sdkEnabledSourceMaps: boolean;
    /** The SDK set the `sourcemap` option of Nitro to `'hidden'`. */
    sdkEnabledNitroSourceMaps: boolean;
};
export declare function createSourceMapState(): SourceMapState;
/**
 * A BugTrack plugin for adding the @bugtrack/bundler-plugins/vite to automatically upload source maps to BugTrack.
 */
export declare function makeAddBugTrackVitePlugin(options: BugTrackTanstackStartOptions, state?: SourceMapState): Plugin[];
/**
 * A BugTrack plugin for TanStack Start React to enable "hidden" source maps if they are unset.
 */
export declare function makeEnableSourceMapsVitePlugin(options: BugTrackTanstackStartOptions, state?: SourceMapState): Plugin[];
/** There are 3 ways to set up source map generation (https://github.com/bugtrack/bugtrack-javascript/issues/13993)
 *
 *     1. User explicitly disabled source maps
 *       - keep this setting (emit a warning that errors won't be unminified in BugTrack)
 *       - We won't upload anything
 *
 *     2. Users enabled source map generation (true, 'hidden', 'inline') or set `build.rolldownOptions.output.sourcemap`.
 *       - keep this setting (don't do anything - like deletion - besides uploading)
 *
 *     3. Users didn't set source maps generation
 *       - we enable 'hidden' source maps generation when BugTrack can upload them, or when `sourcemaps.delete: false`
 *         keeps them for a manual upload
 *       - without `sourcemaps.delete` we pass `sdkDeleteSourceMaps: true`, so the bundler plugin removes
 *         these .map files from the build output
 *
 * @internal Only exported for testing.
 */
export declare function getUpdatedSourceMapSettings(viteConfig: UserConfig, bugtrackPluginOptions?: BugTrackTanstackStartOptions): boolean | 'inline' | 'hidden' | undefined;
//# sourceMappingURL=sourceMaps.d.ts.map