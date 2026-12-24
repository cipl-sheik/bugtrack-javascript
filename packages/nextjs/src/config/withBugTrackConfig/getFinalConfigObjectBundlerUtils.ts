/* oxlint-disable max-lines */
import { getInstalledModules } from '@bugtrack/bundler-plugins/loader-utils';
import { stringifyForCodeInjection } from '@bugtrack/core';
import {
  BUNDLE_SAFE_INSTRUMENTED_PACKAGES,
  filterInstrumentedExternals,
  ORCHESTRION_RUNTIME_EXTERNAL_PACKAGES,
} from '../diagnosticsChannelInjection';
import { getBuildLogger } from '../buildLogger';
import { handleRunAfterProductionCompile } from '../handleRunAfterProductionCompile';
import type { RouteManifest } from '../manifest/types';
import {
  getDeleteSourceMapsOption,
  SDK_DELETES_SOURCE_MAPS_MESSAGE,
  bugtrackEnablesSourceMaps,
  setSdkDeletesSourceMaps,
} from '../sourceMapOptions';
import { constructTurbopackConfig } from '../turbopack';
import type { NextConfigObject, BugTrackBuildOptions, TurbopackOptions } from '../types';
import { detectActiveBundler, supportsProductionCompileHook, supportsTurbopackRuleCondition } from '../util';
import { constructWebpackConfigFunction, getExcludeTracing, getTreeshakeDefines } from '../webpack';
import { DEFAULT_SERVER_EXTERNAL_PACKAGES } from './constants';
import type { VercelCronsConfigResult } from './getFinalConfigObjectUtils';

const UNSUPPORTED_TURBOPACK_WARNING_SHOWN = '__BUGTRACK_UNSUPPORTED_TURBOPACK_WARNING_SHOWN__';

/**
 * Information about the active bundler and feature support based on Next.js version.
 */
export type BundlerInfo = {
  isTurbopack: boolean;
  isWebpack: boolean;
  isTurbopackSupported: boolean;
};

/**
 * Detects which bundler is active (webpack vs turbopack) and whether turbopack features are supported.
 */
export function getBundlerInfo(nextJsVersion: string | undefined): BundlerInfo {
  const activeBundler = detectActiveBundler();
  const isTurbopack = activeBundler === 'turbopack';
  const isWebpack = activeBundler === 'webpack';
  const isTurbopackSupported = supportsProductionCompileHook(nextJsVersion ?? '');

  return { isTurbopack, isWebpack, isTurbopackSupported };
}

/**
 * Warns if turbopack is in use but the detected Next.js version is unsupported.
 */
export function maybeWarnAboutUnsupportedTurbopack(
  nextJsVersion: string | undefined,
  bundlerInfo: BundlerInfo,
  silent?: boolean,
): void {
  // Warn if using turbopack with an unsupported Next.js version
  if (
    !bundlerInfo.isTurbopackSupported &&
    bundlerInfo.isTurbopack &&
    !silent &&
    process.env[UNSUPPORTED_TURBOPACK_WARNING_SHOWN] !== '1'
  ) {
    // Next.js may evaluate its config in child processes, which inherit this state from their parent.
    process.env[UNSUPPORTED_TURBOPACK_WARNING_SHOWN] = '1';
    getBuildLogger(silent).warn(
      `[@bugtrack/nextjs] WARNING: You are using the BugTrack SDK with Turbopack. The BugTrack SDK is compatible with Turbopack on Next.js version 15.4.1 or later. You are currently on ${nextJsVersion}. Please upgrade to a newer Next.js version to use the BugTrack SDK with Turbopack.`,
    );
  }
}

/**
 * Warns if `moduleMetadata` is set on a Turbopack build, where it currently has no effect.
 *
 * The Turbopack metadata loader only injects `applicationKey`; arbitrary `moduleMetadata` is
 * webpack-only for now. Without this warning the option would be a silent no-op on Next.js 16+,
 * where Turbopack is the default.
 */
export function maybeWarnAboutTurbopackModuleMetadata(
  userBugTrackOptions: BugTrackBuildOptions,
  bundlerInfo: BundlerInfo,
): void {
  if (bundlerInfo.isTurbopack && userBugTrackOptions.moduleMetadata) {
    getBuildLogger(userBugTrackOptions.silent).warn(
      '[@bugtrack/nextjs] WARNING: `moduleMetadata` is currently only applied on webpack builds and has no effect on Turbopack builds. Use `applicationKey` if you need `thirdPartyErrorFilterIntegration` support, which works on both bundlers.',
    );
  }
}

/**
 * Warns if `useRunAfterProductionCompileHook` is enabled in webpack mode but the Next.js version is unsupported.
 */
export function maybeWarnAboutUnsupportedRunAfterProductionCompileHook(
  nextJsVersion: string | undefined,
  userBugTrackOptions: BugTrackBuildOptions,
  bundlerInfo: BundlerInfo,
): void {
  // Webpack case - warn if trying to use runAfterProductionCompile hook with unsupported Next.js version
  if (
    userBugTrackOptions.useRunAfterProductionCompileHook &&
    !supportsProductionCompileHook(nextJsVersion ?? '') &&
    bundlerInfo.isWebpack
  ) {
    getBuildLogger(userBugTrackOptions.silent).warn(
      '[@bugtrack/nextjs] The configured `useRunAfterProductionCompileHook` option is not compatible with your current Next.js version. This option is only supported on Next.js version 15.4.1 or later. Will not run source map and release management logic.',
    );
  }
}

/**
 * Constructs turbopack config when turbopack is active.
 */
export function maybeConstructTurbopackConfig(
  incomingUserNextConfigObject: NextConfigObject,
  userBugTrackOptions: BugTrackBuildOptions,
  routeManifest: RouteManifest | undefined,
  nextJsVersion: string | undefined,
  bundlerInfo: BundlerInfo,
  vercelCronsConfigResult: VercelCronsConfigResult,
  releaseName: string | undefined,
): TurbopackOptions | undefined {
  if (!bundlerInfo.isTurbopack) {
    return undefined;
  }

  // Only pass crons config if the span-based approach is enabled
  const vercelCronsConfig = vercelCronsConfigResult.strategy === 'spans' ? vercelCronsConfigResult.config : undefined;

  return constructTurbopackConfig({
    userNextConfig: incomingUserNextConfigObject,
    userBugTrackOptions,
    routeManifest,
    nextJsVersion,
    vercelCronsConfig,
    releaseName,
  });
}

/**
 * Resolves whether to wire up orchestrion build-time instrumentation.
 *
 * Only on when the transform can actually run: Turbopack needs rule `condition`s (Next.js 16+), and
 * webpack needs BugTrack's config. Otherwise un-externalizing the bundle-safe packages would leave
 * them bundled *and* uninstrumented, so keep the feature off.
 */
export function resolveBuildTimeInstrumentationOption(
  userBugTrackOptions: BugTrackBuildOptions,
  bundlerInfo: BundlerInfo,
  nextJsVersion: string | undefined,
): boolean {
  if (userBugTrackOptions.buildTimeInstrumentation === false) {
    return false;
  }

  if (bundlerInfo.isTurbopack) {
    return !!nextJsVersion && supportsTurbopackRuleCondition(nextJsVersion);
  }

  return !userBugTrackOptions.webpack?.disableBugTrackConfig;
}

/**
 * Resolves whether to use the `runAfterProductionCompile` hook based on options and bundler.
 */
export function resolveUseRunAfterProductionCompileHookOption(
  userBugTrackOptions: BugTrackBuildOptions,
  bundlerInfo: BundlerInfo,
): boolean {
  // If not explicitly set, turbopack uses the runAfterProductionCompile hook (as there are no alternatives), webpack does not.
  return userBugTrackOptions.useRunAfterProductionCompileHook ?? (bundlerInfo.isTurbopack ? true : false);
}

/**
 * Hooks into Next.js' `compiler.runAfterProductionCompile` to run BugTrack release/sourcemap handling.
 *
 * Note: this mutates `incomingUserNextConfigObject`.
 *
 * @returns Whether the hook is set up.
 */
export function maybeSetUpRunAfterProductionCompileHook({
  incomingUserNextConfigObject,
  userBugTrackOptions,
  releaseName,
  nextJsVersion,
  bundlerInfo,
  turboPackConfig,
  shouldUseRunAfterProductionCompileHook,
}: {
  incomingUserNextConfigObject: NextConfigObject;
  userBugTrackOptions: BugTrackBuildOptions;
  releaseName: string | undefined;
  nextJsVersion: string | undefined;
  bundlerInfo: BundlerInfo;
  turboPackConfig: TurbopackOptions | undefined;
  shouldUseRunAfterProductionCompileHook: boolean;
}): boolean {
  if (!shouldUseRunAfterProductionCompileHook || !supportsProductionCompileHook(nextJsVersion ?? '')) {
    return false;
  }

  const runBugTrackHook = (distDir: string): Promise<void> =>
    handleRunAfterProductionCompile(
      {
        releaseName,
        distDir,
        buildTool: bundlerInfo.isTurbopack ? 'turbopack' : 'webpack',
        usesNativeDebugIds: bundlerInfo.isTurbopack ? turboPackConfig?.debugIds : undefined,
        sriEnabled: !!incomingUserNextConfigObject.experimental?.sri,
      },
      userBugTrackOptions,
    );

  if (incomingUserNextConfigObject?.compiler?.runAfterProductionCompile === undefined) {
    incomingUserNextConfigObject.compiler ??= {};

    incomingUserNextConfigObject.compiler.runAfterProductionCompile = async ({ distDir }) => {
      await runBugTrackHook(distDir);
    };
    return true;
  }

  if (typeof incomingUserNextConfigObject.compiler.runAfterProductionCompile === 'function') {
    incomingUserNextConfigObject.compiler.runAfterProductionCompile = new Proxy(
      incomingUserNextConfigObject.compiler.runAfterProductionCompile,
      {
        async apply(target, thisArg, argArray) {
          const { distDir }: { distDir: string } = argArray[0] ?? { distDir: '.next' };
          await target.apply(thisArg, argArray);
          await runBugTrackHook(distDir);
        },
      },
    );
    return true;
  }

  getBuildLogger(userBugTrackOptions.silent).warn(
    '[@bugtrack/nextjs] The configured `compiler.runAfterProductionCompile` option is not a function. Will not run source map and release management logic.',
  );
  return false;
}

/**
 * For supported turbopack builds, auto-enables browser sourcemaps and defaults to deleting them after upload.
 *
 * Note: this mutates `incomingUserNextConfigObject`.
 *
 * @param hookIsSetUp Whether the `runAfterProductionCompile` hook is set up. Only this hook uploads and
 * deletes the source maps of a turbopack build. Without it they would stay in `.next/static`, where
 * they are served publicly.
 */
export function maybeEnableTurbopackSourcemaps(
  incomingUserNextConfigObject: NextConfigObject,
  userBugTrackOptions: BugTrackBuildOptions,
  bundlerInfo: BundlerInfo,
  hookIsSetUp: boolean,
): void {
  // Enable source maps for turbopack builds
  const { isTurbopack, isTurbopackSupported } = bundlerInfo;
  if (!isTurbopackSupported || !isTurbopack || !bugtrackEnablesSourceMaps(userBugTrackOptions, hookIsSetUp)) {
    return;
  }

  // Only set if not already configured by user
  if (incomingUserNextConfigObject.productionBrowserSourceMaps !== undefined) {
    return;
  }

  const logger = getBuildLogger(userBugTrackOptions.silent);

  if (userBugTrackOptions.debug) {
    logger.log('[@bugtrack/nextjs] Automatically enabling browser source map generation for turbopack build.');
  }
  incomingUserNextConfigObject.productionBrowserSourceMaps = true;

  // Enable source map deletion if not explicitly disabled
  if (getDeleteSourceMapsOption(userBugTrackOptions) !== undefined) {
    return;
  }

  if (userBugTrackOptions.debug) {
    logger.warn(SDK_DELETES_SOURCE_MAPS_MESSAGE);
  }

  setSdkDeletesSourceMaps(userBugTrackOptions);
}

/**
 * Returns the patch which ensures server-side auto-instrumented packages are externalized.
 */
export function getServerExternalPackagesPatch(
  incomingUserNextConfigObject: NextConfigObject,
  nextMajor: number | undefined,
  buildTimeInstrumentation = false,
): Partial<NextConfigObject> {
  // With build-time instrumentation, only bundle-safe packages leave OUR defaults (→ build-time
  // loader); everything else stays external (→ runtime module hook), including the orchestrion
  // machinery itself, which breaks when bundled.
  const mergeExternals = (userProvided: string[] | undefined): string[] => {
    const defaults = buildTimeInstrumentation
      ? filterInstrumentedExternals(DEFAULT_SERVER_EXTERNAL_PACKAGES, BUNDLE_SAFE_INSTRUMENTED_PACKAGES)
      : DEFAULT_SERVER_EXTERNAL_PACKAGES;
    return [
      ...(userProvided || []),
      ...defaults,
      ...(buildTimeInstrumentation ? ORCHESTRION_RUNTIME_EXTERNAL_PACKAGES : []),
      // Next.js resolves bundled packages without the `bun` and `deno` export conditions. When it is external, Bun and
      // Deno resolve `@bugtrack/nextjs` at run time and load their entry.
      ...((process.versions.bun || process.versions.deno) &&
      !incomingUserNextConfigObject.transpilePackages?.includes('@bugtrack/nextjs')
        ? ['@bugtrack/nextjs']
        : []),
    ];
  };

  if (nextMajor && nextMajor >= 15) {
    return { serverExternalPackages: mergeExternals(incomingUserNextConfigObject.serverExternalPackages) };
  }

  return {
    experimental: {
      ...incomingUserNextConfigObject.experimental,
      serverComponentsExternalPackages: mergeExternals(
        incomingUserNextConfigObject.experimental?.serverComponentsExternalPackages,
      ),
    },
  };
}

/**
 * Returns the patch for injecting BugTrack's webpack config function (if enabled and applicable).
 */
export function getWebpackPatch({
  incomingUserNextConfigObject,
  userBugTrackOptions,
  releaseName,
  routeManifest,
  nextJsVersion,
  shouldUseRunAfterProductionCompileHook,
  hookIsSetUp,
  bundlerInfo,
  vercelCronsConfigResult,
}: {
  incomingUserNextConfigObject: NextConfigObject;
  userBugTrackOptions: BugTrackBuildOptions;
  releaseName: string | undefined;
  routeManifest: RouteManifest | undefined;
  nextJsVersion: string | undefined;
  shouldUseRunAfterProductionCompileHook: boolean;
  hookIsSetUp: boolean;
  bundlerInfo: BundlerInfo;
  vercelCronsConfigResult: VercelCronsConfigResult;
}): Partial<NextConfigObject> {
  if (!bundlerInfo.isWebpack || userBugTrackOptions.webpack?.disableBugTrackConfig) {
    return {};
  }

  return {
    webpack: constructWebpackConfigFunction({
      userNextConfig: incomingUserNextConfigObject,
      userBugTrackOptions,
      releaseName,
      routeManifest,
      nextJsVersion,
      useRunAfterProductionCompileHook: shouldUseRunAfterProductionCompileHook,
      // With the hook option, the webpack plugins leave the upload and the deletion to the hook.
      sourceMapUploadStepRuns: !shouldUseRunAfterProductionCompileHook || hookIsSetUp,
      vercelCronsConfigResult,
    }),
  };
}

/**
 * Applies the `bundleSizeOptimizations` flags to Turbopack builds through `compiler.define`.
 *
 * Note: this mutates `incomingUserNextConfigObject`.
 */
export function maybeSetTurbopackTreeshakeDefines(
  incomingUserNextConfigObject: NextConfigObject,
  userBugTrackOptions: BugTrackBuildOptions,
  bundlerInfo: BundlerInfo,
): void {
  if (!bundlerInfo.isTurbopackSupported || !bundlerInfo.isTurbopack) {
    return;
  }

  const defines = getTreeshakeDefines(userBugTrackOptions);
  if (Object.keys(defines).length > 0) {
    incomingUserNextConfigObject.compiler = {
      ...incomingUserNextConfigObject.compiler,
      define: {
        // Must stay booleans: Turbopack injects string values as string literals, so `'false'` would be truthy.
        ...defines,
        ...incomingUserNextConfigObject.compiler?.define,
      },
    };
  }

  // Next.js throws when `define` and `defineServer` both set a flag. There is no define for the client only,
  // so excluding tracing only there relies on `_bugtrackTracing`, see `setUpBuildTimeVariables`.
  const excludeTracing = getExcludeTracing(userBugTrackOptions);
  if (
    excludeTracing.server &&
    !excludeTracing.client &&
    incomingUserNextConfigObject.compiler?.define?.__BUGTRACK_TRACING__ === undefined
  ) {
    incomingUserNextConfigObject.compiler = {
      ...incomingUserNextConfigObject.compiler,
      defineServer: {
        __BUGTRACK_TRACING__: false,
        ...incomingUserNextConfigObject.compiler?.defineServer,
      },
    };
  }
}

/**
 * Returns the patch that replaces the `__BUGTRACK_SERVER_MODULES__` placeholder in Turbopack server builds through
 * `compiler.defineServer`, like the BugTrack webpack plugin does for webpack builds.
 */
export function getTurbopackServerModulesPatch(
  incomingUserNextConfigObject: NextConfigObject,
  bundlerInfo: BundlerInfo,
): Partial<NextConfigObject> {
  if (!bundlerInfo.isTurbopackSupported || !bundlerInfo.isTurbopack) {
    return {};
  }

  const serverModules = getInstalledModules(process.cwd());
  if (Object.keys(serverModules).length === 0) {
    return {};
  }

  return {
    compiler: {
      ...incomingUserNextConfigObject.compiler,
      defineServer: {
        // Next.js only accepts strings here, so the SDK gets the versions as JSON.
        __BUGTRACK_SERVER_MODULES__: stringifyForCodeInjection(serverModules),
        ...incomingUserNextConfigObject.compiler?.defineServer,
      },
    },
  };
}

/**
 * Returns the patch for adding turbopack config (if enabled and supported).
 */
export function getTurbopackPatch(
  bundlerInfo: BundlerInfo,
  turboPackConfig: TurbopackOptions | undefined,
): Partial<NextConfigObject> {
  if (!bundlerInfo.isTurbopackSupported || !bundlerInfo.isTurbopack) {
    return {};
  }

  return { turbopack: turboPackConfig };
}
