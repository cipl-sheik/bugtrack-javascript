/**
 * BugTrack plugin for Bun's bundler (`bun build`).
 *
 * Usage:
 *
 * ```ts
 * import { bugtrackBunPlugin } from '@bugtrack/bun/plugin';
 * await Bun.build({
 *   entrypoints: ['./app.ts'],
 *   outdir: './dist',
 *   sourcemap: 'external',
 *   plugins: [bugtrackBunPlugin({ org: '…', project: '…', authToken: process.env.BUGTRACK_AUTH_TOKEN })],
 * });
 * ```
 *
 * For `bun run` on Bun 1.5 or later, preload `@bugtrack/bun/import` instead.
 *
 * @module
 */
import { bugtrackBunPlugin as bugtrackBunBundlerPlugin } from '@bugtrack/bundler-plugins/bun';
import type { BugTrackBunPluginOptions as BugTrackBunPluginOptionsBase } from '@bugtrack/bundler-plugins/bun';
import type { InstrumentationConfig } from '@bugtrack/server-utils';
import { bugtrackOrchestrionPlugin } from '@bugtrack/server-utils/orchestrion/bun';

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
// oxlint-disable-next-line typescript/no-explicit-any
export function bugtrackBunPlugin(options?: BugTrackBunPluginOptions): any {
  const bundlerPlugin = bugtrackBunBundlerPlugin(options);
  const orchestrionPlugin: { setup: (build: unknown) => void } = bugtrackOrchestrionPlugin(options);

  return {
    name: 'bugtrack-bun',
    setup(build: Parameters<typeof bundlerPlugin.setup>[0]): void {
      bundlerPlugin.setup(build);
      orchestrionPlugin.setup(build);
    },
  };
}
