import { warnOnIgnoredAutoInstrumentOption } from '@bugtrack/bundler-plugins/core';
import { isThenable, warnOnConflictingSourceMapOptions, warnOnRemovedBuildOptions } from '@bugtrack/core';
import { showCodingAgentBuildHint } from '../agentBuildHint';
import { getBuildLogger } from '../buildLogger';
import type { ExportedNextConfig as NextConfig, NextConfigFunction, BugTrackBuildOptions } from '../types';
import { DEFAULT_SERVER_EXTERNAL_PACKAGES } from './constants';
import { getFinalConfigObject } from './getFinalConfigObject';

export { DEFAULT_SERVER_EXTERNAL_PACKAGES };

const DEPRECATED_AUTO_INSTRUMENT_OPTIONS = [
  ['autoInstrumentServerFunctions', 'serverFunctions'],
  ['autoInstrumentMiddleware', 'middleware'],
  ['autoInstrumentAppDirectory', 'appDirectory'],
] as const;

/**
 * Wraps a user's Next.js config and applies BugTrack build-time behavior (instrumentation + sourcemap upload).
 *
 * Supports both object and function Next.js configs.
 *
 * @param nextConfig - The user's exported Next.js config
 * @param bugtrackBuildOptions - Options to configure BugTrack's build-time behavior
 * @returns The wrapped Next.js config (same shape as the input)
 */
export function withBugTrackConfig<C>(nextConfig?: C, bugtrackBuildOptions: BugTrackBuildOptions = {}): C {
  void showCodingAgentBuildHint(process.cwd());

  const logWarning = (message: string): void => getBuildLogger(bugtrackBuildOptions.silent).warn(message);
  warnOnRemovedBuildOptions(bugtrackBuildOptions, ['unstable_bugtrackWebpackPluginOptions'], logWarning);
  warnOnRemovedBuildOptions(bugtrackBuildOptions.webpack, ['unstable_bugtrackWebpackPluginOptions'], logWarning);
  // The bundler plugin does not get `sourcemaps.delete` or the user's `deleteSourcemapsAfterUpload`.
  warnOnConflictingSourceMapOptions(bugtrackBuildOptions.sourcemaps, logWarning);
  // TODO(v12): remove along with the deprecated options
  if (bugtrackBuildOptions.autoInstrument !== undefined) {
    for (const [deprecatedOption, target] of DEPRECATED_AUTO_INSTRUMENT_OPTIONS) {
      // oxlint-disable-next-line typescript/no-deprecated
      if (bugtrackBuildOptions.webpack?.[deprecatedOption] !== undefined) {
        warnOnIgnoredAutoInstrumentOption(`webpack.${deprecatedOption}`, `autoInstrument.${target}`, message =>
          logWarning(`[@bugtrack/nextjs] ${message}`),
        );
      }
    }
  }

  const castNextConfig = (nextConfig as NextConfig) || {};
  if (typeof castNextConfig === 'function') {
    return function (this: unknown, ...webpackConfigFunctionArgs: unknown[]): ReturnType<NextConfigFunction> {
      const maybePromiseNextConfig: ReturnType<typeof castNextConfig> = castNextConfig.apply(
        this,
        webpackConfigFunctionArgs,
      );

      if (isThenable(maybePromiseNextConfig)) {
        return maybePromiseNextConfig.then(promiseResultNextConfig => {
          return getFinalConfigObject(promiseResultNextConfig, bugtrackBuildOptions);
        });
      }

      return getFinalConfigObject(maybePromiseNextConfig, bugtrackBuildOptions);
    } as C;
  } else {
    return getFinalConfigObject(castNextConfig, bugtrackBuildOptions) as C;
  }
}
