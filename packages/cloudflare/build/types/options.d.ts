import type { CloudflareOptions } from './client';
/**
 * Merges the options passed in from the user with the options we read from
 * the Cloudflare `env` environment variable object.
 *
 * Release is determined with the following priority (highest to lowest):
 * 1. User-provided release option
 * 2. BUGTRACK_RELEASE environment variable
 * 3. The release that a BugTrack bundler plugin injected into the build (`globalThis.BUGTRACK_RELEASE.id`)
 * 4. CF_VERSION_METADATA.id binding (if configured in the wrangler config)
 *
 * @param options - The options passed in from the user.
 * @param env - The environment variables.
 *
 * @returns The final options.
 */
export declare function getFinalOptions(options: CloudflareOptions | undefined, env: unknown): CloudflareOptions;
//# sourceMappingURL=options.d.ts.map