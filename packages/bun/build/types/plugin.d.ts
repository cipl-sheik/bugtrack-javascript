import type { BugTrackBunPluginOptions as BugTrackBunPluginOptionsBase } from '@bugtrack/bundler-plugins/bun';
import type { InstrumentationConfig } from '@bugtrack/server-utils';
export type BugTrackBunPluginOptions = BugTrackBunPluginOptionsBase & {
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
 * Bun plugin that combines the BugTrack bundler plugin (source maps, release
 * injection, …) with the code transformer (build-time `diagnostics_channel`
 * instrumentation for server libraries).
 */
export declare function bugtrackBunPlugin(options?: BugTrackBunPluginOptions): any;
//# sourceMappingURL=plugin.d.ts.map