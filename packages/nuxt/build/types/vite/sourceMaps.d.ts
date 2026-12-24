import type { Nuxt } from '@nuxt/schema';
import { type InternalOptions } from '@bugtrack/bundler-plugins/core';
import type { NitroConfig } from 'nitropack';
import type { Plugin } from 'vite';
import type { BugTrackNuxtModuleOptions } from '../common/types';
import { type DeletionFallback } from './sourceMapDeletion';
import { type SourceMapSetting } from './sourceMapSettings';
/**
 * Whether the user enabled (true, 'hidden', 'inline') or disabled (false) source maps
 */
export type UserSourceMapSetting = 'enabled' | 'disabled' | 'unset' | undefined;
type AddVitePluginOptions = {
    dev?: boolean;
    build?: boolean;
    server?: boolean;
    client?: boolean;
};
/** The public runtime config key that gives the release to the client SDK. */
export declare const NUXT_RELEASE_RUNTIME_CONFIG_KEY = "_bugtrackRelease";
/**
 *  Setup source maps for BugTrack inside the Nuxt module during build time (in Vite for Nuxt and Rollup for Nitro).
 */
export declare function setupSourceMaps(moduleOptions: BugTrackNuxtModuleOptions, nuxt: Nuxt, addVitePlugin: (plugin: Plugin[], options?: AddVitePluginOptions) => void, hasClientConfigFile?: boolean, viteServer?: boolean): void;
/**
 *  Generates source maps upload options for the BugTrack Vite and Rollup plugin.
 *
 *  Only exported for Testing purposes.
 */
export declare function getPluginOptions(moduleOptions: BugTrackNuxtModuleOptions, shouldDeleteFilesFallback?: DeletionFallback): InternalOptions;
/** only exported for testing  */
export declare function changeNuxtSourceMapSettings(nuxt: Nuxt, bugtrackModuleOptions: BugTrackNuxtModuleOptions): {
    client: UserSourceMapSetting;
    server: UserSourceMapSetting;
};
/** Logs warnings about potentially conflicting source map settings.
 *  Configures `sourcemapExcludeSources` and `sourcemapMinify` in Nitro to make source maps usable in BugTrack.
 *
 * only exported for testing
 */
export declare function validateNitroSourceMapSettings(nuxt: {
    options: {
        sourcemap?: SourceMapSetting | {
            server?: SourceMapSetting;
        };
    };
}, nitroConfig: NitroConfig, bugtrackModuleOptions: BugTrackNuxtModuleOptions): void;
export {};
//# sourceMappingURL=sourceMaps.d.ts.map