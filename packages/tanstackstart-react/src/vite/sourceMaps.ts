import { bugtrackVitePlugin } from '@bugtrack/bundler-plugins/vite';
import * as path from 'node:path';
import type { Plugin, UserConfig } from 'vite';
import { hasOutputSourceMapSetting, isNitroService, NITRO_ENVIRONMENT } from './nitroSourceMaps';
import { bugtrackEnablesSourceMaps } from './bugtrackEnablesSourceMaps';
import type { BugTrackTanstackStartOptions } from './bugtrackTanstackStart';

/** TanStack Router and Start split route files into virtual modules, e.g. `index.tsx?tss-serverfn-split`. */
const TANSTACK_SPLIT_QUERY_REGEX = /\?ts[rs]-[^/]*$/;

/** Sources such as `virtual:#nitro/runtime` are no file paths. Two letters at least, so drive letters, like `C:`, are not matched by the regex. */
const SCHEME_REGEX = /^[a-z][a-z\d+.-]+:/i;

/**
 * Makes source paths relative to the project root and removes TanStack's split queries, so that client and server
 * frames show the path of the source file, such as `src/routes/index.tsx`.
 *
 * Paths in a source map are relative to the map's directory, which the default hook ignores.
 *
 * @internal Only exported for testing.
 */
export function rewriteTanstackStartSource(source: string, _map: unknown, context?: { mapDir: string }): string {
  const sourcePath = source.replace(TANSTACK_SPLIT_QUERY_REGEX, '');

  if (SCHEME_REGEX.test(sourcePath)) {
    return sourcePath;
  }

  const absolutePath = path.resolve(context?.mapDir ?? process.cwd(), sourcePath);
  return path.relative(process.cwd(), absolutePath).split(path.sep).join('/');
}

/** Shared by the source map plugins of one build. */
export type SourceMapState = {
  /** The SDK set the top-level `build.sourcemap` to `'hidden'`. */
  sdkEnabledSourceMaps: boolean;
  /** The SDK set the `sourcemap` option of Nitro to `'hidden'`. */
  sdkEnabledNitroSourceMaps: boolean;
};

export function createSourceMapState(): SourceMapState {
  return { sdkEnabledSourceMaps: false, sdkEnabledNitroSourceMaps: false };
}

/**
 * Whether the SDK turned on the source maps that the bundler plugin decides on. The plugin passes the name of an
 * environment with its own `build.sourcemap`, and `undefined` for the top-level setting. With `nitro/vite`, the `ssr`
 * service has its own setting too: Nitro reads its maps after the build, so they stay.
 */
function hasSdkEnabledSourceMaps(state: SourceMapState, environment: string | undefined): boolean {
  if (environment === undefined) {
    return state.sdkEnabledSourceMaps;
  }
  return environment === NITRO_ENVIRONMENT && state.sdkEnabledNitroSourceMaps;
}

/**
 * A BugTrack plugin for adding the @bugtrack/bundler-plugins/vite to automatically upload source maps to BugTrack.
 */
export function makeAddBugTrackVitePlugin(
  options: BugTrackTanstackStartOptions,
  state: SourceMapState = createSourceMapState(),
): Plugin[] {
  const {
    applicationKey,
    authToken,
    autoInstrument,
    bundleSizeOptimizations,
    debug,
    errorHandler,
    headers,
    moduleMetadata,
    org,
    project,
    release,
    bugtrackUrl,
    silent,
    sourcemaps,
    telemetry,
    reactComponentAnnotation,
  } = options;

  const bugtrackPlugins = bugtrackVitePlugin({
    applicationKey,
    authToken: authToken ?? process.env.BUGTRACK_AUTH_TOKEN,
    autoInstrument,
    bundleSizeOptimizations: bundleSizeOptimizations ?? undefined,
    debug: debug ?? false,
    errorHandler,
    headers,
    moduleMetadata,
    org: org ?? process.env.BUGTRACK_ORG,
    project: project ?? process.env.BUGTRACK_PROJECT,
    release,
    silent,
    sourcemaps: {
      assets: sourcemaps?.assets,
      // oxlint-disable-next-line typescript/no-deprecated
      disable: sourcemaps?.disable,
      upload: sourcemaps?.upload,
      injectDebugIds: sourcemaps?.injectDebugIds,
      delete: sourcemaps?.delete,
      ignore: sourcemaps?.ignore,
      rewriteSources: sourcemaps?.rewriteSources ?? rewriteTanstackStartSource,
      resolveSourceMap: sourcemaps?.resolveSourceMap,
      // oxlint-disable-next-line typescript/no-deprecated
      filesToDeleteAfterUpload: sourcemaps?.filesToDeleteAfterUpload,
      // Called when the bundler plugin decides, after the SDK's enable plugins ran.
      // The SDK never read the user's `deleteSourcemapsAfterUpload`. `delete` replaces it.
      // A user's own `filesToDeleteAfterUpload` replaces the SDK's deletion.
      sdkDeleteSourceMaps:
        // oxlint-disable-next-line typescript/no-deprecated
        sourcemaps?.delete === undefined && sourcemaps?.filesToDeleteAfterUpload === undefined
          ? environment => hasSdkEnabledSourceMaps(state, environment) || undefined
          : undefined,
    },
    reactComponentAnnotation: {
      enabled: reactComponentAnnotation?.enabled ?? undefined,
      ignoredComponents: reactComponentAnnotation?.ignoredComponents ?? undefined,
    },
    telemetry: telemetry ?? true,
    url: bugtrackUrl,
    _metaOptions: {
      telemetry: {
        metaFramework: 'tanstackstart-react',
      },
    },
  });

  // Nitro bundles the output of its services again. Debug IDs from a service would end up in Nitro's output and point
  // to the service's source maps instead of Nitro's.
  for (const plugin of bugtrackPlugins) {
    plugin.api?.skipEnvironment(isNitroService);
  }

  // The SDK's own transform plugin annotates components, in one pass with its other rules.
  return bugtrackPlugins.filter(plugin => plugin.name !== 'bugtrack-vite-transform');
}

/**
 * A BugTrack plugin for TanStack Start React to enable "hidden" source maps if they are unset.
 */
export function makeEnableSourceMapsVitePlugin(
  options: BugTrackTanstackStartOptions,
  state: SourceMapState = createSourceMapState(),
): Plugin[] {
  return [
    {
      name: 'bugtrack-tanstackstart-react-source-maps',
      apply: 'build',
      enforce: 'post',
      config(viteConfig) {
        const sourcemap = getUpdatedSourceMapSettings(viteConfig, options);
        state.sdkEnabledSourceMaps = sourcemap !== viteConfig.build?.sourcemap;
        return sourcemap === undefined ? {} : { build: { sourcemap } };
      },
    },
  ];
}

/** There are 3 ways to set up source map generation (https://github.com/bugtrack/bugtrack-javascript/issues/13993)
 *
 *     1. User explicitly disabled source maps
 *       - keep this setting (emit a warning that errors won't be unminified in BugTrack)
 *       - We won't upload anything
 *
 *     2. Users enabled source map generation (true, 'hidden', 'inline') or set `build.rolldownOptions.output.sourcemap`.
 *       - keep this setting (don't do anything - like deletion - besides uploading)
 *
 *     3. Users didn't set source maps generation
 *       - we enable 'hidden' source maps generation when BugTrack can upload them, or when `sourcemaps.delete: false`
 *         keeps them for a manual upload
 *       - without `sourcemaps.delete` we pass `sdkDeleteSourceMaps: true`, so the bundler plugin removes
 *         these .map files from the build output
 *
 * @internal Only exported for testing.
 */
export function getUpdatedSourceMapSettings(
  viteConfig: UserConfig,
  bugtrackPluginOptions?: BugTrackTanstackStartOptions,
): boolean | 'inline' | 'hidden' | undefined {
  viteConfig.build = viteConfig.build || {};

  const viteUserSourceMapSetting = viteConfig.build?.sourcemap;
  const settingKey = 'vite.build.sourcemap';
  const debug = bugtrackPluginOptions?.debug;

  // Respect user source map setting if it is explicitly set
  if (viteUserSourceMapSetting === false) {
    if (debug) {
      console.warn(
        `[BugTrack] Source map generation is currently disabled in your TanStack Start configuration (\`${settingKey}: false\`). BugTrack won't override this setting. Without source maps, code snippets on the BugTrack Issues page will remain minified.`,
      );
    } else {
      console.warn('[BugTrack] Source map generation is disabled in your TanStack Start configuration.');
    }

    return viteUserSourceMapSetting;
  } else if (viteUserSourceMapSetting && ['hidden', 'inline', true].includes(viteUserSourceMapSetting)) {
    if (debug) {
      console.log(
        `[BugTrack] We discovered \`${settingKey}\` is set to \`${viteUserSourceMapSetting.toString()}\`. BugTrack will keep this source map setting.`,
      );
    }

    return viteUserSourceMapSetting;
  } else if (hasOutputSourceMapSetting(viteConfig.build)) {
    if (debug) {
      console.log(
        '[BugTrack] We discovered `vite.build.rolldownOptions.output.sourcemap`, which overrides `vite.build.sourcemap`. BugTrack will keep this source map setting.',
      );
    }

    return undefined;
  }

  if (!bugtrackEnablesSourceMaps(bugtrackPluginOptions ?? {})) {
    return undefined;
  }

  if (debug) {
    console.log(
      `[BugTrack] Enabled source map generation in the build options with \`${settingKey}: 'hidden'\`. The source maps will be ${
        bugtrackPluginOptions?.sourcemaps?.delete === false ? 'kept in' : 'removed from'
      } the build output.`,
    );
  }

  return 'hidden';
}
