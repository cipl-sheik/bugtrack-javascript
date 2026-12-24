/** Holds `app.buildAssetsDir`. Set by the generated client config plugin and server runtime-flags module. */
export declare const NUXT_BUILD_ASSETS_DIR_GLOBAL = "__bugtrack_nuxt_build_assets_dir";
/** Holds `app.cdnURL`. Set by the generated client config plugin. */
export declare const NUXT_CDN_URL_GLOBAL = "__bugtrack_nuxt_cdn_url";
/** Holds the paths of the files in `public/`, without `app.baseURL`. Set by the server runtime-flags module. */
export declare const NUXT_PUBLIC_FILES_GLOBAL = "__bugtrack_nuxt_public_files";
/**
 * Returns `app.buildAssetsDir` with a leading and a trailing slash.
 * Returns `undefined` for `/`, because there build output and routes share one path.
 */
export declare function getNuxtBuildAssetsDir(buildAssetsDir?: string): string | undefined;
/** Returns `app.baseURL` + `app.buildAssetsDir`, the path prefix of build output requests to the server. */
export declare function getNuxtBuildAssetsPath(baseURL?: string, buildAssetsDir?: string): string | undefined;
/** Returns `app.cdnURL` (or `app.baseURL`) + `app.buildAssetsDir`, the URL prefix the browser loads build output from. */
export declare function getNuxtPublicBuildAssetsUrl(): string | undefined;
/** Returns the request paths of the files in `public/`, with `app.baseURL`. */
export declare function getNuxtPublicFilePaths(): string[];
//# sourceMappingURL=buildAssets.d.ts.map