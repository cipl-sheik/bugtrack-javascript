import type { Plugin } from 'vite';
import type { CustomBugTrackVitePluginOptions, BugTrackSvelteKitPluginOptions } from './types';
/**
 * Vite Plugins for the BugTrack SvelteKit SDK, taking care of creating
 * BugTrack releases and uploading source maps to BugTrack.
 *
 * BugTrack adds a few additional properties to your Vite config.
 * Make sure, it is registered before the SvelteKit plugin.
 */
export declare function bugtrackSvelteKit(options?: BugTrackSvelteKitPluginOptions): Promise<Plugin[]>;
/**
 * This function creates the options for the custom BugTrack Vite plugin.
 * The options are derived from the BugTrack SvelteKit plugin options.
 *
 * only exported for testing
 */
export declare function generateVitePluginOptions(svelteKitPluginOptions: BugTrackSvelteKitPluginOptions): CustomBugTrackVitePluginOptions | null;
//# sourceMappingURL=bugtrackVitePlugins.d.ts.map