import { type InternalOptions, type Options } from '@bugtrack/bundler-plugins/core';
import type { BugTrackVitePluginInternalOptions } from '@bugtrack/bundler-plugins/vite';
import type { NitroConfig } from 'nitropack';
/**
 * The sides whose source maps only exist because BugTrack enabled them, and where Nitro writes them once it is set
 * up. `publicDir` is only set for a builder other than Vite, where no Vite plugin removes the client maps.
 */
export type DeletionFallback = {
    client: boolean;
    server: boolean;
    serverDir?: string;
    publicDir?: string;
};
/**
 * Globs for the source maps in Nitro's output directories of the sides whose source maps only exist because BugTrack
 * enabled them. Empty until Nitro is set up. With the Vite builder, the Vite plugin removes the client maps itself.
 *
 * `sourcemaps.delete` replaces that rule: `true` covers both sides, `false` none.
 */
export declare function getFallbackFilesToDelete(fallback: DeletionFallback | undefined, deleteOption?: boolean): string[];
/**
 * `rollupConfig.output.sourcemap` overrides `sourcemap.server`, so the server source maps are then the user's.
 * `sourcemaps.delete: true` removes the server maps, so no `sourceMappingURL` comment may point to them.
 */
export declare function applyNitroSourceMapSettings(nitroConfig: NitroConfig, fallback: DeletionFallback, deleteOption: boolean | undefined): void;
/** Only the Vite builder runs the Vite plugin that removes the client source maps. */
export declare function isViteBuilder(nuxt: {
    options: {
        builder?: unknown;
    };
}): boolean;
export declare function logBugTrackEnabledSourceMaps(fallback: DeletionFallback, deleteOption?: boolean): void;
/**
 * Options for the Vite plugin of the client build. It removes the client maps BugTrack enabled, unless the
 * user set `filesToDeleteAfterUpload`. The user's glob runs in the Nitro build instead, because a broad
 * glob would also match the SSR maps Nitro still needs. The SDK never read the user's
 * `deleteSourcemapsAfterUpload`, and `delete` replaces it.
 *
 * `sourcemaps.delete` replaces that rule for the client environment: `true` removes every client map, `false`
 * none. The plugin does not get the option itself, because it would also remove the SSR maps.
 *
 * The Vite server runs no Nitro, so a second plugin runs in its server environments (`viteServer`) and applies
 * the same rules to the server maps there.
 */
export declare function withClientSourceMapDeletion(options: BugTrackVitePluginInternalOptions, userSourcemaps: Pick<NonNullable<Options['sourcemaps']>, 'delete' | 'filesToDeleteAfterUpload'> | undefined, fallback: DeletionFallback, viteServer?: boolean): BugTrackVitePluginInternalOptions;
export declare function withoutSourceMapDeletion(options: InternalOptions): InternalOptions;
export declare function deleteSourceMapsAfterBuild(options: InternalOptions): Promise<void>;
/**
 * Deletes the files in `publicDir` that match `sdkFilesToDeleteAfterUpload`. Nitro answers a request for a file
 * it listed at build time but cannot read with a 500. Files outside `publicDir` are deleted in `close`.
 */
export declare function deletePublicSourceMaps(options: InternalOptions, publicDir: string): Promise<void>;
//# sourceMappingURL=sourceMapDeletion.d.ts.map