import type { CloudflareOptions } from './client';
import type { StrictCloudflareOptions } from './types';
/**
 * Plugin middleware for Cloudflare Pages.
 *
 * Initializes the SDK and wraps cloudflare pages requests with SDK instrumentation.
 *
 * @example Simple usage
 *
 * ```javascript
 * // functions/_middleware.js
 * import * as BugTrack from '@bugtrack/cloudflare';
 *
 * export const onRequest = BugTrack.bugtrackPagesPlugin({
 *   dsn: process.env.BUGTRACK_DSN,
 *   tracesSampleRate: 1.0,
 * });
 * ```
 *
 * @example Usage with handler function to access context for environmental variables
 *
 * ```javascript
 * import * as BugTrack from '@bugtrack/cloudflare';
 *
 * const const onRequest = BugTrack.bugtrackPagesPlugin((context) => ({
 *   dsn: context.env.BUGTRACK_DSN,
 *   tracesSampleRate: 1.0,
 * })
 * ```
 *
 * @param handlerOrOptions Configuration options or a function that returns configuration options.
 * @returns A plugin function that can be used in Cloudflare Pages.
 */
export declare function bugtrackPagesPlugin<Env = any, Params extends string = any, Data extends Record<string, unknown> = Record<string, unknown>, PluginParams = any, O = unknown>(handler: (context: EventPluginContext<Env, Params, Data, PluginParams>) => StrictCloudflareOptions<O>): PagesPluginFunction<Env, Params, Data, PluginParams>;
export declare function bugtrackPagesPlugin<Env = any, Params extends string = any, Data extends Record<string, unknown> = Record<string, unknown>, PluginParams = any>(options: CloudflareOptions): PagesPluginFunction<Env, Params, Data, PluginParams>;
//# sourceMappingURL=pages-plugin.d.ts.map