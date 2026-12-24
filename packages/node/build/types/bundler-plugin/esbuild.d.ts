import type { BugTrackEsbuildPluginOptions as BugTrackEsbuildPluginOptionsBase } from '@bugtrack/bundler-plugins/esbuild';
import type { InstrumentationConfig } from '@bugtrack/server-utils';
import type { EsbuildPlugin } from '@bugtrack/server-utils/orchestrion/esbuild';
export type BugTrackEsbuildPluginOptions = BugTrackEsbuildPluginOptionsBase & {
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
};
/**
 * esbuild plugin that bundles the BugTrack esbuild bundler plugin (source maps,
 * release injection, …) together with the code transformer
 * (build-time `diagnostics_channel` instrumentation for Node libraries).
 *
 * It is a drop-in replacement for `@bugtrack/bundler-plugins/esbuild` and accepts
 * the same options.
 * @example
 * ```ts
 * // build.mjs
 * import { bugtrackEsbuildPlugin } from '@bugtrack/node/esbuild';
 * await esbuild.build({ plugins: [bugtrackEsbuildPlugin({ org: '…', project: '…' })] });
 * ```
 */
export declare function bugtrackEsbuildPlugin(options?: BugTrackEsbuildPluginOptions): EsbuildPlugin;
//# sourceMappingURL=esbuild.d.ts.map