import type { Plugin, UserConfig } from 'vite';
import type { ResolvedKitConfig } from './kitConfig';
import type { CustomBugTrackVitePluginOptions } from './types';
/**
 * Creates a new Vite plugin that uses the unplugin-based BugTrack Vite plugin to create
 * releases and upload source maps to BugTrack.
 *
 * Because the unplugin-based BugTrack Vite plugin doesn't work ootb with SvelteKit,
 * we need to add some additional stuff to make source maps work:
 *
 * - the `config` hook needs to be added to generate source maps
 * - the `configResolved` hook tells us when to upload source maps.
 *   We only want to upload once at the end, given that SvelteKit makes multiple builds
 * - the `closeBundle` hook is used to flatten server source maps, which at the moment is necessary for SvelteKit.
 *   After the maps are flattened, they're uploaded to BugTrack as in the original plugin.
 *   see: https://github.com/sveltejs/kit/discussions/9608
 *
 * @returns the custom BugTrack Vite plugin
 */
export declare function makeCustomBugTrackVitePlugins(options: CustomBugTrackVitePluginOptions, deps: {
    /** Resolved once and shared with the other BugTrack plugins - see the note in `bugtrackSvelteKit()` */
    getAdapterOutputDir: () => Promise<string>;
    getKitConfig: () => Promise<ResolvedKitConfig>;
}): Promise<Plugin[]>;
/** There are 3 ways to set up source map generation (https://github.com/bugtrack/bugtrack-j avascript/issues/13993)
 *
 *     1. User explicitly disabled source maps
 *       - keep this setting (emit a warning that errors won't be unminified in BugTrack)
 *       - We won't upload anything
 *
 *     2. Users enabled source map generation (true, 'hidden', 'inline').
 *       - keep this setting (don't do anything - like deletion - besides uploading)
 *       - with `sourcemaps.delete: true`, switch `true` to 'hidden', because the maps are deleted
 *
 *     3. Users didn't set source maps generation
 *       - we enable 'hidden' source maps generation when BugTrack uploads the maps, or when
 *         `sourcemaps.delete: false` keeps them for a manual upload. Otherwise we leave it unset
 *       - delete all .map files after the upload (we emit a log about this)
 *
 * --> only exported for testing
 */
export declare function _getUpdatedSourceMapSettings(viteConfig: UserConfig, bugtrackPluginOptions?: CustomBugTrackVitePluginOptions): boolean | 'inline' | 'hidden' | undefined;
//# sourceMappingURL=sourceMaps.d.ts.map