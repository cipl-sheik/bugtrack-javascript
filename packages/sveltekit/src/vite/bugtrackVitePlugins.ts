import { getDisabledSourcemapsOptions, readVercelCronsJson, resolveAutoInstrument } from '@bugtrack/bundler-plugins/core';
import { bugtrackVitePlugin } from '@bugtrack/bundler-plugins/vite';
import { consoleSandbox, warnOnRemovedBuildOptions } from '@bugtrack/core';
import { bugtrackOrchestrionPlugin } from '@bugtrack/server-utils/orchestrion/vite';
import * as fs from 'fs';
import * as path from 'path';
import type { Plugin } from 'vite';
import { makeAutoInstrumentationPlugin } from './autoInstrument';
import type { SupportedSvelteKitAdapters } from './detectAdapter';
import { detectAdapter } from './detectAdapter';
import { makeGlobalValuesInjectionPlugin } from './injectGlobalValues';
import { createKitConfigResolver } from './kitConfig';
import { makeCustomBugTrackVitePlugins } from './sourceMaps';
import { getAdapterOutputDir } from './svelteConfig';
import { makeTunnelBasePathPlugin } from './tunnelBasePath';
import type { CustomBugTrackVitePluginOptions, BugTrackSvelteKitPluginOptions } from './types';

const DEFAULT_PLUGIN_OPTIONS: BugTrackSvelteKitPluginOptions = {
  autoUploadSourceMaps: true,
  debug: false,
};

/**
 * Vite Plugins for the BugTrack SvelteKit SDK, taking care of creating
 * BugTrack releases and uploading source maps to BugTrack.
 *
 * BugTrack adds a few additional properties to your Vite config.
 * Make sure, it is registered before the SvelteKit plugin.
 */
export async function bugtrackSvelteKit(options: BugTrackSvelteKitPluginOptions = {}): Promise<Plugin[]> {
  warnOnRemovedBuildOptions(options, ['unstable_bugtrackVitePluginOptions']);

  const kitConfigResolver = createKitConfigResolver();
  const getKitConfig = kitConfigResolver.get;

  // The adapter can only be detected once the SvelteKit config is available, so it's resolved
  // lazily (but only once) by the plugins that need it.
  let adapterPromise: Promise<SupportedSvelteKitAdapters> | undefined;
  const getAdapter = (): Promise<SupportedSvelteKitAdapters> =>
    (adapterPromise ??= (async () => options.adapter || detectAdapter(await getKitConfig(), options.debug))());

  // For the Node adapter we invoke `adapter.adapt()` to learn the output directory. It runs from a temp
  // cwd so it can't wipe the real output, but it's still resolved once and before the build writes
  // anything, never from a late hook like `closeBundle`, in case an adapter deletes an absolute `out`.
  let adapterOutputDirPromise: Promise<string> | undefined;
  const getAdapterOutputDirOnce = (): Promise<string> =>
    (adapterOutputDirPromise ??= (async () => getAdapterOutputDir(await getKitConfig(), await getAdapter()))());

  const mergedOptions = {
    ...DEFAULT_PLUGIN_OPTIONS,
    ...options,
  };

  // First so the config settles as early as possible. The plugins below read it in `configResolved`,
  // which Vite runs concurrently, so their order relative to the resolver doesn't matter.
  const bugtrackPlugins: Plugin[] = [
    kitConfigResolver.plugin,
    makeBrowserTracingVariantResolverPlugin(),
    makeOpenTelemetryApiResolverPlugin(),
    makeTunnelBasePathPlugin(getKitConfig),
  ];

  const autoInstrumentationPlugin = makeAutoInstrumentationPlugin({
    ...resolveAutoInstrument(options.autoInstrument, { load: true, serverLoad: true }),
    debug: options.debug || false,
    getKitConfig,
  });
  if (autoInstrumentationPlugin) {
    bugtrackPlugins.push(autoInstrumentationPlugin);
  }

  bugtrackPlugins.push(
    bugtrackOrchestrionPlugin({
      buildTimeInstrumentation: mergedOptions.buildTimeInstrumentation,
    }),
    makeBuildFlagPlugin(),
  );

  const bugtrackVitePluginsOptions = generateVitePluginOptions(mergedOptions);

  const vercelCronsJson = mergedOptions._experimental?.vercelCronsMonitoring
    ? readVercelCronsJson(process.cwd())
    : undefined;

  if (mergedOptions.autoUploadSourceMaps || vercelCronsJson) {
    bugtrackPlugins.push(
      makeGlobalValuesInjectionPlugin({
        getKitConfig,
        // When source maps are enabled, we need to inject the output directory to get a correct
        // stack trace, by using this SDK's `rewriteFrames` integration.
        // This integration picks up the value.
        // TODO: I don't think this is technically correct. Either we always or never inject the output directory.
        // Stack traces shouldn't be different, depending on source maps config. With debugIds, we might not even
        // need to rewrite frames anymore.
        getAdapterOutputDir: mergedOptions.autoUploadSourceMaps ? getAdapterOutputDirOnce : undefined,
        vercelCronsJson,
        debug: mergedOptions.debug,
      }),
    );
  }

  if (bugtrackVitePluginsOptions) {
    const bugtrackVitePlugins = await makeCustomBugTrackVitePlugins(bugtrackVitePluginsOptions, {
      getAdapterOutputDir: getAdapterOutputDirOnce,
      getKitConfig,
    });
    bugtrackPlugins.push(...bugtrackVitePlugins);
  } else if (process.env.NODE_ENV !== 'development') {
    // TODO: Revisit which features the plugin should run when source maps are off. For now it only injects module
    // versions, so `modulesIntegration` reports them when `node_modules` is missing at runtime.
    bugtrackPlugins.push(...bugtrackVitePlugin(getDisabledSourcemapsOptions({ debug: mergedOptions.debug })));
  }

  return bugtrackPlugins;
}

/**
 * Flags `vite build` so `bugtrackHandle` can skip trace meta tags on pages SvelteKit renders at build time
 * (prerendered and adapter fallback pages). Kit renders them in workers that inherit `process.env`, so the
 * flag must stay set until the adapter ran. Afterwards we remove it again, so it doesn't leak into e.g. a
 * server started in the same process after a programmatic build.
 *
 * When that point is reached depends on the Kit version:
 * - Kit 2 renders from the SSR build's `writeBundle` and `closeBundle` hooks. In between, it runs a nested
 *   client build, whose `closeBundle` fires before any page was rendered.
 * - Kit 3 builds all environments via Vite's app builder and renders from `buildApp` hooks afterwards.
 *   Every `closeBundle` fires before that.
 */
function makeBuildFlagPlugin(): Plugin {
  let usesAppBuilder = false;
  let isServerBuild = false;
  let isWatchMode = false;

  const clearFlag = (): void => {
    delete process.env._BUGTRACK_SVELTEKIT_BUILDING;
  };

  // `buildApp` only exists as a plugin hook in Vite 7+
  const plugin: Plugin & { buildApp?: { order: 'post'; handler: () => void } } = {
    name: 'bugtrack-sveltekit-build-flag',
    apply: 'build',
    // Together with `order: 'post'`, this makes our hooks run after Kit's (including its adapter's)
    enforce: 'post',
    config() {
      process.env._BUGTRACK_SVELTEKIT_BUILDING = 'true';
    },
    configResolved(config) {
      usesAppBuilder = !!config.builder;
      isServerBuild = !!config.build.ssr;
      // Kit re-renders pages on every rebuild in watch mode
      isWatchMode = !!config.build.watch;
    },
    closeBundle: {
      order: 'post',
      // oxlint-disable-next-line typescript/no-deprecated -- Rollup needs this to run the hook after earlier hooks finish.
      sequential: true,
      handler() {
        if (!usesAppBuilder && isServerBuild && !isWatchMode) {
          clearFlag();
        }
      },
    },
    buildApp: {
      order: 'post',
      handler: async () => {
        // Without an app builder config, Vite 7+ calls `buildApp` hooks *before* the actual (legacy) build
        if (usesAppBuilder && !isWatchMode) {
          clearFlag();
        }
      },
    },
  };

  return plugin;
}

// A bare subpath (not a relative import) so this plugin's `resolveId` can intercept it.
const BROWSER_TRACING_VARIANT_ID = '@bugtrack/sveltekit/browser-tracing-variant';

/**
 * Redirects the browser-tracing variant import to the Svelte 4 (`$app/stores`) or Svelte 5
 * (`$app/state`) variant per installed SvelteKit version, so only the matching one is bundled and
 * instrumentation runs eagerly (no dynamic import).
 */
function makeBrowserTracingVariantResolverPlugin(): Plugin {
  return {
    name: 'bugtrack-sveltekit-browser-tracing-variant',
    enforce: 'pre',
    // Dev only: esbuild pre-bundles deps before `resolveId` runs, so exclude the SDK to let us
    // redirect the import (not needed for build).
    config(_config, { command }) {
      if (command === 'serve') {
        return { optimizeDeps: { exclude: ['@bugtrack/sveltekit'] } };
      }
      return undefined;
    },
    async resolveId(id) {
      if (id !== BROWSER_TRACING_VARIANT_ID) {
        return null;
      }

      const variantModule = (await isSvelteKit3(id => this.resolve(id, undefined, { skipSelf: true })))
        ? 'svelte5BrowserTracing'
        : 'svelte4BrowserTracing';

      // Point at the variant file next to the SDK's resolved entry (absolute path, so it stays internal).
      const sdkEntry = await this.resolve('@bugtrack/sveltekit', undefined, { skipSelf: true });
      if (!sdkEntry) {
        return null;
      }

      return path.join(path.dirname(sdkEntry.id), 'client', `${variantModule}.js`);
    },
  };
}

const OTEL_API_ID = '@opentelemetry/api';
const OTEL_API_REEXPORT_ID = '@bugtrack/sveltekit/opentelemetry-api';
const OTEL_API_REEXPORT_FILE_REGEX = /[\\/]opentelemetryApi\.js$/;

/**
 * SvelteKit 3 externalizes `@opentelemetry/api` in server builds, so its runtime imports it at runtime
 * from the app root. That only resolves if the app depends on it directly: under pnpm (or Yarn PnP),
 * the copy installed through `@bugtrack/sveltekit` isn't reachable, and Kit fails every request once
 * `tracing.server` is enabled.
 *
 * We redirect the import to our re-export instead, which resolves because the app always depends on
 * `@bugtrack/sveltekit` directly. It stays external, so the Kit runtime and `instrumentation.server.js`
 * still share a single module instance, which is why Kit externalizes it in the first place.
 */
function makeOpenTelemetryApiResolverPlugin(): Plugin {
  let isKit3Promise: Promise<boolean> | undefined;

  return {
    name: 'bugtrack-sveltekit-opentelemetry-api',
    enforce: 'pre',
    // In dev, Kit's import resolves from Kit's own install location, where pnpm links the peer dep.
    apply: 'build',
    async resolveId(id, importer, options) {
      // Skip our own re-export, in case it gets bundled, so it doesn't re-export itself.
      if (id !== OTEL_API_ID || !options?.ssr || (importer && OTEL_API_REEXPORT_FILE_REGEX.test(importer))) {
        return null;
      }

      isKit3Promise ??= isSvelteKit3(id => this.resolve(id, undefined, { skipSelf: true }));
      if (!(await isKit3Promise)) {
        return null;
      }

      // adapter-cloudflare 9 ships unbundled output, so an external import can't be resolved at runtime.
      const { noExternal, external } = this.environment.config.resolve;
      if (noExternal === true && external !== true && !external.includes(OTEL_API_ID)) {
        return this.resolve(OTEL_API_REEXPORT_ID, undefined, { ...options, skipSelf: true });
      }

      return { id: OTEL_API_REEXPORT_ID, external: true };
    },
  };
}

/**
 * Whether to use the SvelteKit 3 (`$app/state`) variant, from the installed `@sveltejs/kit` version
 * (resolved via the bundler, not `process.cwd()`).
 *
 * If the Kit version can't be read, fall back to the Svelte major and warn (never throw): Svelte < 5
 * can't be Kit 3 (use `$app/stores`); on Svelte 5 use `$app/state`, which works on both Kit 2.12+ and
 * Kit 3 — the safe direction, since `$app/stores` hard-breaks on Kit 3.
 */
async function isSvelteKit3(resolve: (id: string) => Promise<{ id: string } | null>): Promise<boolean> {
  const kitMajor = await readPackageMajor(resolve, '@sveltejs/kit/package.json');
  if (kitMajor !== undefined) {
    return kitMajor >= 3;
  }

  const svelteMajor = await readPackageMajor(resolve, 'svelte/package.json');
  const useKit3Variant = svelteMajor === undefined || svelteMajor >= 5;
  consoleSandbox(() => {
    console.warn(
      "[@bugtrack/sveltekit] Couldn't read the installed `@sveltejs/kit` version to set up browser " +
        `tracing; falling back to the Svelte ${svelteMajor ?? '?'} based variant ` +
        `(${useKit3Variant ? '`$app/state`' : '`$app/stores`'}). ` +
        'If browser tracing misbehaves, please report this to the BugTrack SDK team.',
    );
  });
  return useKit3Variant;
}

async function readPackageMajor(
  resolve: (id: string) => Promise<{ id: string } | null>,
  packageJsonId: string,
): Promise<number | undefined> {
  try {
    const resolved = await resolve(packageJsonId);
    if (resolved) {
      const { version } = JSON.parse(fs.readFileSync(resolved.id, 'utf8')) as { version: string };
      const major = parseInt(version.split('.')[0] || '', 10);
      if (!Number.isNaN(major)) {
        return major;
      }
    }
  } catch {
    // ignore — caller handles the `undefined` case
  }
  return undefined;
}

/**
 * This function creates the options for the custom BugTrack Vite plugin.
 * The options are derived from the BugTrack SvelteKit plugin options.
 *
 * only exported for testing
 */
export function generateVitePluginOptions(
  svelteKitPluginOptions: BugTrackSvelteKitPluginOptions,
): CustomBugTrackVitePluginOptions | null {
  let bugtrackVitePluginsOptions: CustomBugTrackVitePluginOptions | null = null;

  // Bundle Size Optimizations
  if (svelteKitPluginOptions.bundleSizeOptimizations) {
    bugtrackVitePluginsOptions = {
      bundleSizeOptimizations: {
        ...svelteKitPluginOptions.bundleSizeOptimizations,
      },
    };
  }

  // Source Maps
  if (svelteKitPluginOptions.autoUploadSourceMaps && process.env.NODE_ENV !== 'development') {
    const {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      autoUploadSourceMaps: _filtered1,
      // Consumed by `bugtrackSvelteKit()` for adapter detection, not by the Vite plugin
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      adapter: _filtered3,
      bugtrackUrl,
      ...newSvelteKitPluginOptions
    } = svelteKitPluginOptions;

    bugtrackVitePluginsOptions = {
      ...(bugtrackVitePluginsOptions ? bugtrackVitePluginsOptions : {}),

      ...newSvelteKitPluginOptions,

      url: bugtrackUrl,

      // override the plugin's debug flag with the one from the top-level options
      debug: svelteKitPluginOptions.debug,
    };

    if (svelteKitPluginOptions.sourcemaps) {
      bugtrackVitePluginsOptions.sourcemaps = {
        ...svelteKitPluginOptions.sourcemaps,
      };
    }

    if (svelteKitPluginOptions.release) {
      bugtrackVitePluginsOptions.release = {
        ...svelteKitPluginOptions.release,
      };
    }
  } else if (bugtrackVitePluginsOptions) {
    // The plugin is only added for the bundle size optimizations here. It
    // reads credentials from the environment, so it would upload otherwise.
    bugtrackVitePluginsOptions.sourcemaps = { upload: false, injectDebugIds: false };
  }

  return bugtrackVitePluginsOptions;
}
