import type { Options } from '@bugtrack/core';
/**
 * Returns the `ignoreSpans` entries for requests to `buildAssetsPath` (`app.baseURL` + `app.buildAssetsDir`), the
 * build output that the static asset filters miss, such as `.map` and `.json` files. Matches `url.path`, because a
 * span name has no path yet when `ignoreSpans` runs. A runtime `NUXT_APP_BASE_URL` disables this filter, because the
 * path comes from build-time config.
 */
export declare function getBuildAssetRequestFilters(buildAssetsPath: string | undefined): NonNullable<Options['ignoreSpans']>;
//# sourceMappingURL=buildAssetRequestFilters.d.ts.map