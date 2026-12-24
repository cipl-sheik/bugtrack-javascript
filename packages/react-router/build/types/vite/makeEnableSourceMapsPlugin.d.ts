import type { Plugin, UserConfig } from 'vite';
import type { BugTrackReactRouterBuildOptions } from './types';
/**
 * The Vite config key that tells the build end hook that the SDK turned on the source maps.
 */
export declare const SDK_ENABLED_SOURCE_MAPS_KEY = "bugtrackSdkEnabledSourceMaps";
/**
 * A BugTrack plugin for React Router to enable "hidden" source maps if they are unset.
 */
export declare function makeEnableSourceMapsPlugin(options: BugTrackReactRouterBuildOptions): Plugin;
/** There are 3 ways to set up source map generation
 *
 *     1. User explicitly disabled source maps
 *       - keep this setting (emit a warning that errors won't be unminified in BugTrack)
 *       - we won't upload anything
 *
 *     2. Users enabled source map generation (true, 'hidden', 'inline').
 *       - keep this setting (don't do anything - like deletion - besides uploading)
 *       - with `sourcemaps.delete: true`, switch `true` to 'hidden', because the maps are deleted
 *
 *     3. Users didn't set source maps generation
 *       - we enable 'hidden' source maps generation when BugTrack uploads the maps, when
 *         `sourcemaps.delete: false` keeps them for a manual upload, or when `sourcemaps.disable`
 *         is set. Otherwise we leave it unset
 *       - delete all .map files after the upload (we emit a log about this)
 *
 * --> only exported for testing
 */
export declare function getUpdatedSourceMapSettings(viteConfig: UserConfig, bugtrackPluginOptions?: BugTrackReactRouterBuildOptions): boolean | 'inline' | 'hidden' | undefined;
//# sourceMappingURL=makeEnableSourceMapsPlugin.d.ts.map