import type { Nuxt } from '@nuxt/schema';
import type { Plugin } from 'rollup';
/**
 * On a Cloudflare preset, wraps the Nitro Worker entry with `withBugTrack` of `@bugtrack/cloudflare`, which gets its
 * options from the default export of `optionsFile`, and names the transaction of each request. It also wraps the
 * Durable Object that Nitro exports with `instrumentDurableObjectWithBugTrack`, and turns off a
 * `bugtrackCloudflareNitroPlugin` of the app. It does nothing in dev and on the `cloudflare-worker` preset.
 */
export declare function setupCloudflareEntry(nuxt: Nuxt, optionsFile: string): void;
/**
 * A Rollup plugin that replaces the Nitro Worker entry with a module that exports its default export and its
 * `$DurableObject` export wrapped by `runtime/utils/wrapCloudflareEntry`, with the options that `optionsFile`
 * returns, and all its other exports unchanged. `buildAssetsPath` is the path of the build output that the SDK ignores.
 *
 * Only exported for testing.
 */
export declare function wrapCloudflareEntryWithBugTrack(entry: string, optionsFile: string, buildAssetsPath?: string): Plugin;
//# sourceMappingURL=cloudflare.d.ts.map