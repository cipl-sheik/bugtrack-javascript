import type { CloudflareOptions } from './client';
import type { DefaultEnv, StrictCloudflareOptions } from './types';
/**
 * Define the BugTrack options for a Cloudflare Worker in a dedicated module.
 *
 * This is the recommended way to configure the SDK when using the Vite plugin's
 * auto-instrumentation: place an `instrument.server.{ts,js,mjs}` file next to
 * the worker entry whose **default export** is the result of this function. The
 * plugin picks it up automatically and hands it to `withBugTrack`.
 *
 * Unlike Node's `BugTrack.init(...)`, the options cannot be applied at module
 * load time on Cloudflare: the DSN and other settings typically come from the
 * per-request `env`, which only exists inside the handler. Pass a callback to
 * read from `env`, or a static object when no `env` access is needed — either
 * way you get full type-checking and autocomplete on {@link CloudflareOptions}.
 *
 * At runtime this is a thin pass-through; it only normalizes a static object
 * into a callback so the plugin always imports a `(env) => options` function.
 *
 * @example
 * ```ts
 * // src/instrument.server.ts
 * import { defineCloudflareOptions } from '@bugtrack/cloudflare';
 *
 * export default defineCloudflareOptions((env) => ({
 *   dsn: env.BUGTRACK_DSN,
 *   tracesSampleRate: 1.0,
 * }));
 * ```
 *
 * @example
 * ```ts
 * // Static options — no `env` access needed
 * export default defineCloudflareOptions({ tracesSampleRate: 1.0 });
 * ```
 */
export declare function defineCloudflareOptions<Env = DefaultEnv, O = unknown>(callback: (env: Env) => StrictCloudflareOptions<O> | undefined): (env: Env) => CloudflareOptions | undefined;
export declare function defineCloudflareOptions<Env = DefaultEnv>(options: CloudflareOptions): (env: Env) => CloudflareOptions | undefined;
//# sourceMappingURL=defineCloudflareOptions.d.ts.map