import type { CloudflareOptions } from '@bugtrack/cloudflare';
import type { NitroApp, NitroAppPlugin } from 'nitropack';
/**
 * BugTrack Cloudflare Nitro plugin for when using the "cloudflare-pages" preset in Nuxt.
 * This plugin automatically sets up BugTrack error monitoring and performance tracking for Cloudflare Pages projects.
 *
 * Instead of adding a `bugtrack.server.config.ts` file, export this plugin in the `server/plugins` directory
 * with the necessary BugTrack options to enable BugTrack for your Cloudflare Pages project.
 *
 *
 * @example Basic usage
 * ```ts
 * // nitro/plugins/bugtrack.ts
 * import { defineNitroPlugin } from '#imports'
 * import { bugtrackCloudflareNitroPlugin } from '@bugtrack/nuxt/module/plugins'
 *
 * export default defineNitroPlugin(bugtrackCloudflareNitroPlugin({
 *   dsn: 'https://examplePublicKey@o0.ingest.bugtrack.io/0',
 *   tracesSampleRate: 1.0,
 * }));
 * ```
 *
 * @example Dynamic configuration with nitroApp
 * ```ts
 * // nitro/plugins/bugtrack.ts
 * import { defineNitroPlugin } from '#imports'
 * import { bugtrackCloudflareNitroPlugin } from '@bugtrack/nuxt/module/plugins'
 *
 * export default defineNitroPlugin(bugtrackCloudflareNitroPlugin(nitroApp => ({
 *   dsn: 'https://examplePublicKey@o0.ingest.bugtrack.io/0',
 *   debug: nitroApp.h3App.options.debug
 * })));
 * ```
 *
 * @deprecated Add a `bugtrack.cloudflare.config.ts` file with the BugTrack setup to the root of the Nuxt app instead.
 *
 * ```ts
 * // bugtrack.cloudflare.config.ts
 * import { defineCloudflareOptions } from '@bugtrack/cloudflare';
 *
 * export default defineCloudflareOptions(env => ({
 *   dsn: env.BUGTRACK_DSN,
 * }));
 * ```
 */
export declare const bugtrackCloudflareNitroPlugin: (optionsOrFn: CloudflareOptions | ((nitroApp: NitroApp) => CloudflareOptions)) => NitroAppPlugin;
//# sourceMappingURL=bugtrack-cloudflare.server.d.ts.map