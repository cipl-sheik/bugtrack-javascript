import { bugtrackWebpackPlugin as bugtrackWebpackBundlerPlugin } from '@bugtrack/bundler-plugins/webpack';
import type { BugTrackWebpackPluginOptions as BugTrackWebpackPluginOptionsBase } from '@bugtrack/bundler-plugins/webpack';
import type { InstrumentationConfig } from '@bugtrack/server-utils';
import { bugtrackOrchestrionWebpackPlugin } from '@bugtrack/server-utils/orchestrion/webpack';

export type BugTrackWebpackPluginOptions = BugTrackWebpackPluginOptionsBase & {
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

type WebpackCompiler = Parameters<ReturnType<typeof bugtrackWebpackBundlerPlugin>['apply']>[0];

/**
 * webpack plugin that bundles the BugTrack webpack bundler plugin (source maps,
 * release injection, …) together with the code transformer
 * (build-time `diagnostics_channel` instrumentation for Node libraries).
 *
 * It is a drop-in replacement for `@bugtrack/bundler-plugins/webpack` and accepts
 * the same options.
 * @example
 * ```ts
 * // webpack.config.mjs
 * import { bugtrackWebpackPlugin } from '@bugtrack/node/webpack';
 * export default { plugins: [bugtrackWebpackPlugin({ org: '…', project: '…' })] };
 * ```
 */
export function bugtrackWebpackPlugin(options?: BugTrackWebpackPluginOptions): {
  apply: (compiler: WebpackCompiler) => void;
} {
  const bundlerPlugin = bugtrackWebpackBundlerPlugin(options) as { apply: (compiler: WebpackCompiler) => void };
  const orchestrionPlugin = bugtrackOrchestrionWebpackPlugin(options) as { apply: (compiler: WebpackCompiler) => void };

  return {
    apply(compiler: WebpackCompiler): void {
      bundlerPlugin.apply(compiler);
      orchestrionPlugin.apply(compiler);
    },
  };
}
