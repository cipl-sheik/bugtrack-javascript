import type { BugTrackRollupPluginOptions as BugTrackRollupPluginOptionsBase } from '@bugtrack/bundler-plugins/rollup';
import type { InstrumentationConfig } from '@bugtrack/server-utils';
import type { RollupPlugin } from '@bugtrack/server-utils/orchestrion/rollup';
export type BugTrackRollupPluginOptions = BugTrackRollupPluginOptionsBase & {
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
 * Rollup plugin that bundles the BugTrack Rollup bundler plugin (source maps,
 * release injection, bundle size optimizations, …) together with the
 * code transformer (build-time `diagnostics_channel` instrumentation
 * for Node libraries).
 *
 * It is a drop-in replacement for `@bugtrack/bundler-plugins/rollup` and accepts
 * the same options.
 * @example
 * ```ts
 * // rollup.config.js
 * import { bugtrackRollupPlugin } from '@bugtrack/node/rollup';
 * export default { plugins: [bugtrackRollupPlugin({ org: '…', project: '…' })] };
 * ```
 */
export declare function bugtrackRollupPlugin(options?: BugTrackRollupPluginOptions): RollupPlugin[];
//# sourceMappingURL=rollup.d.ts.map