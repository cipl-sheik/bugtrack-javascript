import type { ExcludeTracingOptions } from '@bugtrack/core';
import type { RouteManifest } from './manifest/types';
import type { NextConfigObject, BugTrackBuildOptions, WebpackConfigFunction } from './types';
import type { VercelCronsConfigResult } from './withBugTrackConfig/getFinalConfigObjectUtils';
/**
 * Construct the function which will be used as the nextjs config's `webpack` value.
 *
 * Sets:
 *   - `devtool`, to ensure high-quality sourcemaps are generated
 *   - `entry`, to include user's bugtrack config files (where `BugTrack.init` is called) in the build
 *   - `plugins`, to add BugTrackWebpackPlugin
 *
 * @param userNextConfig The user's existing nextjs config, as passed to `withBugTrackConfig`
 * @param userBugTrackOptions The user's BugTrackWebpackPlugin config, as passed to `withBugTrackConfig`
 * @returns The function to set as the nextjs config's `webpack` value
 */
export declare function constructWebpackConfigFunction({ userNextConfig, userBugTrackOptions, releaseName, routeManifest, nextJsVersion, useRunAfterProductionCompileHook, sourceMapUploadStepRuns, vercelCronsConfigResult, }: {
    userNextConfig: NextConfigObject;
    userBugTrackOptions: BugTrackBuildOptions;
    releaseName: string | undefined;
    routeManifest: RouteManifest | undefined;
    nextJsVersion: string | undefined;
    useRunAfterProductionCompileHook: boolean | undefined;
    /** Whether a build step uploads and deletes the source maps. Without one, BugTrack turns none on. */
    sourceMapUploadStepRuns: boolean;
    vercelCronsConfigResult: VercelCronsConfigResult;
}): WebpackConfigFunction;
/**
 * Returns whether the client and the server builds exclude tracing through `excludeTracing`.
 */
export declare function getExcludeTracing(userBugTrackOptions?: BugTrackBuildOptions): Required<ExcludeTracingOptions>;
/**
 * Returns whether the build replaces `__BUGTRACK_TRACING__` with `false` for the given runtime, through
 * `excludeTracing` or a define the user set themselves. Without a runtime, whether it does so for any runtime.
 */
export declare function isTracingExcludedAtBuildTime(userNextConfig: NextConfigObject, userBugTrackOptions?: BugTrackBuildOptions, runtime?: 'client' | 'server'): boolean;
/**
 * Returns the tree-shaking flags to define for the given runtime, based on the user's configuration. Without a
 * runtime, the flags that apply to every runtime.
 * https://docs.bugtrack.io/platforms/javascript/guides/nextjs/configuration/tree-shaking/
 */
export declare function getTreeshakeDefines(userBugTrackOptions: BugTrackBuildOptions, runtime?: 'client' | 'server'): Record<string, boolean>;
//# sourceMappingURL=webpack.d.ts.map