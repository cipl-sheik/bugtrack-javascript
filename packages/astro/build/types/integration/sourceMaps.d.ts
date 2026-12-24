import type { AstroConfig, AstroIntegrationLogger } from 'astro';
import type { BugTrackOptions } from './types';
/**
 * Whether the user enabled (true, 'hidden', 'inline') or disabled (false) source maps
 */
export type UserSourceMapSetting = 'enabled' | 'disabled' | 'unset' | undefined;
/** There are 3 ways to set up source map generation (https://github.com/bugtrack/bugtrack-javascript/issues/13993)
 *
 *     1. User explicitly disabled source maps
 *       - keep this setting (emit a warning that errors won't be unminified in BugTrack)
 *       - We won't upload anything
 *
 *     2. Users enabled source map generation (true, 'hidden', 'inline') or set `sourcemap` in the output options.
 *       - keep this setting (don't do anything - like deletion - besides uploading)
 *
 *     3. Users didn't set source maps generation
 *       - we enable 'hidden' source maps generation when BugTrack can upload the maps, or when
 *         `sourcemaps.delete: false` keeps them for a manual upload. Otherwise we leave it unset
 *       - we remove the maps from the build output, except in a Cloudflare `_worker.js` folder and
 *         with `sourcemaps.delete: false`
 *
 * --> only exported for testing
 */
export declare function _getUpdatedSourceMapSettings(astroConfig: AstroConfig, bugtrackOptions: BugTrackOptions | undefined, logger: AstroIntegrationLogger): {
    previousUserSourceMapSetting: UserSourceMapSetting;
    updatedSourceMapSetting: boolean | 'inline' | 'hidden' | undefined;
};
/**
 * Whether the user set `build.sourcemap` for the given Vite environment.
 * Astro copies the top-level setting into the `client` environment, so
 * the bundler plugin also passes that name when the user set nothing there.
 */
export declare function hasEnvironmentSourceMapSetting(astroConfig: AstroConfig, environment: string | undefined): boolean;
//# sourceMappingURL=sourceMaps.d.ts.map