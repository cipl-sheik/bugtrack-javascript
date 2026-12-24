import type { InternalOptions as BugTrackBuildPluginOptions } from '@bugtrack/bundler-plugins/core';
import type { BugTrackBuildOptions } from './types';
declare const LOGGER_PREFIXES: {
    readonly 'webpack-nodejs': '[@bugtrack/nextjs - Node.js]';
    readonly 'webpack-edge': '[@bugtrack/nextjs - Edge]';
    readonly 'webpack-client': '[@bugtrack/nextjs - Client]';
    readonly 'after-production-compile-webpack': '[@bugtrack/nextjs - After Production Compile (Webpack)]';
    readonly 'after-production-compile-turbopack': '[@bugtrack/nextjs - After Production Compile (Turbopack)]';
};
type BuildTool = keyof typeof LOGGER_PREFIXES;
/**
 * Normalizes Windows paths to POSIX format for glob patterns
 */
export declare function normalizePathForGlob(distPath: string): string;
/**
 * Get BugTrack Build Plugin options for both webpack and turbopack builds.
 * These options can be used in two ways:
 * 1. The options can be built in a single operation after the production build completes
 * 2. The options can be built in multiple operations, one for each webpack build
 */
export declare function getBuildPluginOptions({ bugtrackBuildOptions, releaseName, distDirAbsPath, buildTool, useRunAfterProductionCompileHook, }: {
    bugtrackBuildOptions: BugTrackBuildOptions;
    releaseName: string | undefined;
    distDirAbsPath: string;
    buildTool: BuildTool;
    useRunAfterProductionCompileHook?: boolean;
}): BugTrackBuildPluginOptions;
export {};
//# sourceMappingURL=getBuildPluginOptions.d.ts.map