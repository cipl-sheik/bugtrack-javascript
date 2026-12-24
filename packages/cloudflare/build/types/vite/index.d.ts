import { type AutoInstrumentOption } from '@bugtrack/bundler-plugins/core';
/**
 * Options for {@link bugtrackCloudflareVitePlugin}.
 */
export interface BugTrackCloudflareVitePluginOptions {
    /**
     * Path to the wrangler config, relative to the Vite root (or absolute).
     * Set this when your config doesn't use a default name — e.g. when you
     * pass `configPath: './wrangler.agent.jsonc'` to `@cloudflare/vite-plugin`,
     * which the BugTrack plugin cannot see. When set, only this file is read
     * (no default-name probing), and a warning is emitted if it is missing or
     * unparseable.
     *
     * @default undefined (reads `cloudflare.config.ts` at the Vite root, otherwise probes `wrangler.json`,
     * `wrangler.jsonc`, `wrangler.toml` there)
     */
    wranglerConfigPath?: string;
    /**
     * Build-time automatic instrumentation of supported dependencies (e.g.
     * database clients like `mysql`) so the BugTrack Cloudflare SDK can trace them
     * without monkey-patching, which wouldn't work in workerd anyway.
     *
     * When enabled, the plugin injects `diagnostics_channel.tracingChannel` calls
     * into the bundled packages and, next to each, a snippet that registers the
     * matching BugTrack channel-subscriber factory on the global marker, which the
     * SDK picks up in `BugTrack.withBugTrack()`. Both `vite build` and `vite dev` are
     * instrumented. Set to `false` to opt out.
     *
     * @default true
     */
    buildTimeInstrumentation?: boolean;
    /**
     * Automatic instrumentation of your Worker code at build time, by target.
     *
     * - `worker`: wraps your Worker at build time so you don't have to edit
     *   your entry: the plugin reads your `cloudflare.config.ts` or wrangler
     *   config, wraps the default export with `BugTrack.withBugTrack()` (sourcing
     *   options from a co-located `instrument.*` file, falling back to env),
     *   and wraps any configured Durable Object class with
     *   `instrumentDurableObjectWithBugTrack`. Both `vite build` and `vite dev`
     *   are instrumented. Already-wrapped entries are left alone, so this is
     *   safe alongside manual instrumentation.
     *   A native Void app needs no wrangler config: the plugin wraps the
     *   Worker entry that Void generates and reads the options from an
     *   `instrument.server.*` file in the Vite root.
     *
     * Set to `false` to turn off all targets, or pass an object to turn single
     * targets on or off. The targets that the object does not name stay on.
     *
     * The `worker` target also adds the bindings that resolve to the wrapped classes (this worker's
     * own Durable Objects and self service bindings) to `rpcTracePropagationBindings`. Bindings to
     * other workers stay opt-in, their receivers may not run BugTrack.
     *
     * The `worker` target also sets the `name` of your config as the default `serverName` and the
     * compatibility date as the runtime version, also for handlers you wrap yourself.
     *
     * @default true
     */
    autoInstrument?: AutoInstrumentOption<{
        worker: boolean;
    }>;
    /**
     * Wraps your Worker at build time. Set to `false` to opt out.
     *
     * @default true
     *
     * @deprecated Use `autoInstrument` instead, e.g. `autoInstrument: { worker: false }`.
     */
    autoInstrumentation?: boolean;
}
/**
 * BugTrack Vite plugin for Cloudflare Workers.
 *
 * Add this plugin to your Vite configuration to enable additional BugTrack
 * instrumentation for Cloudflare Workers built with Vite.
 *
 * By default, the plugin
 * - build-time instruments supported dependencies (such as database clients) so
 *   they are traced without changing your application code — opt out with
 *   `buildTimeInstrumentation: false`, and
 * - wraps your Worker entry (and any Durable Object, Workflow or
 *   WorkerEntrypoint class in your `cloudflare.config.ts` or wrangler config) with the matching BugTrack
 *   helper — opt out with `autoInstrument: false` and call
 *   `BugTrack.withBugTrack()` yourself. WorkerEntrypoint classes that another Vite
 *   plugin adds to the Worker's exports, such as the Workers Cache entrypoints
 *   of vinext, are wrapped as well.
 *
 * @example
 * ```ts
 * // vite.config.ts
 * import { cloudflare } from '@cloudflare/vite-plugin';
 * import { bugtrackCloudflareVitePlugin } from '@bugtrack/cloudflare/vite';
 * import { defineConfig } from 'vite';
 *
 * export default defineConfig({
 *   plugins: [cloudflare(), bugtrackCloudflareVitePlugin()],
 * });
 * ```
 */
export declare function bugtrackCloudflareVitePlugin(options?: BugTrackCloudflareVitePluginOptions): Array<{
    name: string;
}>;
//# sourceMappingURL=index.d.ts.map