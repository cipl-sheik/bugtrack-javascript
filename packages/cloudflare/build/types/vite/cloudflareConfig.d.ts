import { type ResolvedWorkerConfig } from './wranglerConfig';
/**
 * Reads `cloudflare.config.ts`, the config file of `@cloudflare/vite-plugin` v2, with the loader
 * of `@cloudflare/config`, which the plugin uses too.
 *
 * Returns `undefined` when `root` has no such file, and throws when the loader or the file fails
 * to load.
 */
export declare function resolveCloudflareConfig(root: string, mode: string | undefined): Promise<ResolvedWorkerConfig | undefined>;
//# sourceMappingURL=cloudflareConfig.d.ts.map