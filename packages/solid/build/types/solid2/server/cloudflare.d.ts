import { defineCloudflareOptions as defineCloudflareOptionsBase } from '@bugtrack/cloudflare';
/**
 * Defines the BugTrack options for a Solid 2 app on Cloudflare Workers, like `defineCloudflareOptions` of
 * `@bugtrack/cloudflare`, and adds Solid's server integrations to the default integrations.
 *
 * @example
 * ```ts
 * // instrument.server.ts
 * import { defineCloudflareOptions } from '@bugtrack/solid/solid2/cloudflare';
 *
 * export default defineCloudflareOptions(env => ({
 *   dsn: env.BUGTRACK_DSN,
 *   tracesSampleRate: 1.0,
 * }));
 * ```
 */
export declare const defineCloudflareOptions: typeof defineCloudflareOptionsBase;
//# sourceMappingURL=cloudflare.d.ts.map