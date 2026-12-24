import type { BugTrackVitePluginOptions as BugTrackVitePluginOptionsBase } from '@bugtrack/bundler-plugins/vite';
import type { InstrumentationConfig } from '@bugtrack/server-utils';
import type { VitePlugin } from '@bugtrack/server-utils/orchestrion/vite';
import type { BugTrackNitroVitePluginOptions } from '@bugtrack/server-utils/nitro/vite';
export type BugTrackVitePluginOptions = BugTrackVitePluginOptionsBase & {
    /**
     * @ignore This is for internal use only when this plugin is consumed by a framework SDK
     */
    instrumentations?: InstrumentationConfig[];
    /**
     * Automatic instrumentation of server-side dependencies at build time.
     *
     * Set to `false` to turn it off.
     *
     * @default true
     */
    buildTimeInstrumentation?: boolean;
    /**
     * Options for a Nitro app (`nitro/vite`). Other apps ignore them.
     */
    nitro?: BugTrackNitroVitePluginOptions;
};
/**
 * Vite plugin that bundles the BugTrack Vite bundler plugin (source maps, release
 * injection, bundle size optimizations, …) together with the code
 * transformer (build-time `diagnostics_channel` instrumentation for Node
 * libraries).
 *
 * It is a drop-in replacement for `@bugtrack/bundler-plugins/vite` and accepts the
 * same options.
 *
 * In a Nitro app (`nitro/vite`), it also sets up BugTrack on the Nitro server, so the app needs no `bugtrackNitro()`
 * module in its Nitro config.
 *
 * @example
 * ```ts
 * // vite.config.ts
 * import { bugtrackVitePlugin } from '@bugtrack/node/vite';
 * export default { plugins: [bugtrackVitePlugin({ org: '…', project: '…' })] };
 * ```
 */
export declare function bugtrackVitePlugin(options?: BugTrackVitePluginOptions): VitePlugin[];
//# sourceMappingURL=vite.d.ts.map