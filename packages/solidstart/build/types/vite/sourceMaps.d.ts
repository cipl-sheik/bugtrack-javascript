import type { Plugin, UserConfig } from 'vite';
import type { BugTrackSolidStartOptions } from './bugtrackSolidStart';
import type { BugTrackSolidStartPluginOptions } from './types';
type SourceMapSettingOptions = {
    debug?: boolean;
    sourcemaps?: {
        disable?: boolean | 'disable-upload';
        upload?: boolean;
        injectDebugIds?: boolean;
        delete?: boolean;
        deleteSourcemapsAfterUpload?: boolean;
    };
};
/** Shared by the two plugins of one build. */
export type SourceMapState = {
    /** The SDK turned on hidden source maps because the user did not set `build.sourcemap`. */
    sdkEnabledSourceMaps: boolean;
};
/**
 * A BugTrack plugin for adding the @bugtrack/bundler-plugins/vite plugin to automatically upload source maps to BugTrack.
 *
 * @param runtimeRelease The release the server adds to the page (see `getRuntimeRelease`). When set, the release is
 * only injected into the server builds.
 */
export declare function makeAddBugTrackVitePlugin(options: BugTrackSolidStartPluginOptions, state?: SourceMapState, runtimeRelease?: string): Plugin[];
/**
 * SolidStart 2 counterpart of `makeAddBugTrackVitePlugin`, reading the flat `BuildTimeOptionsBase`
 * fields rather than the nested `sourceMapsUploadOptions`.
 *
 * @param runtimeRelease The release the server adds to the page (see `getRuntimeRelease`). When set, the release is
 * only injected into the server environments.
 */
export declare function makeAddBugTrackVitePluginSolidStart2(options: BugTrackSolidStartOptions, state?: SourceMapState, runtimeRelease?: string): Plugin[];
/**
 * A BugTrack plugin for SolidStart to enable "hidden" source maps if they are unset. Used by both
 * SolidStart majors.
 */
export declare function makeEnableSourceMapsVitePlugin(options: SourceMapSettingOptions, state?: SourceMapState): Plugin[];
/** There are 3 ways to set up source map generation (https://github.com/bugtrack/bugtrack-javascript/issues/13993)
 *
 *     1. User explicitly disabled source maps
 *       - keep this setting (emit a warning that errors won't be unminified in BugTrack)
 *       - We won't upload anything
 *
 *     2. Users enabled source map generation (true, 'hidden', 'inline').
 *       - keep this setting (don't do anything - like deletion - besides uploading)
 *
 *     3. Users didn't set source maps generation
 *       - we enable 'hidden' source maps generation when BugTrack uploads the maps, or when
 *         `sourcemaps.delete: false` keeps them for a manual upload. Otherwise we leave it unset
 *       - without `sourcemaps.delete` we pass `sdkDeleteSourceMaps: true`, so the maps never
 *         reach the build output
 *
 * --> only exported for testing
 */
export declare function getUpdatedSourceMapSettings(viteConfig: UserConfig, bugtrackPluginOptions?: SourceMapSettingOptions): boolean | 'inline' | 'hidden' | undefined;
export {};
//# sourceMappingURL=sourceMaps.d.ts.map