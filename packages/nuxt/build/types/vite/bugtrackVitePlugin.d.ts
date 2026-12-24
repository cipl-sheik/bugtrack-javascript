import type { Nuxt } from '@nuxt/schema';
import type { Plugin } from 'vite';
import type { BugTrackNuxtModuleOptions } from '../common/types';
/**
 * Creates a Vite plugin that adds the BugTrack Vite plugin and validates source map settings.
 */
export declare function validateSourceMapsOptionsPlugin(options: {
    nuxt: Nuxt;
    moduleOptions: BugTrackNuxtModuleOptions;
    sourceMapsEnabled: boolean;
}): Plugin;
//# sourceMappingURL=bugtrackVitePlugin.d.ts.map