import { resolveSourceMapsFeatures } from '@bugtrack/core';
import type { VitePlugin } from '../orchestrion/bundler/vite';
import { createBugTrackNitroModule } from './module';
import type { BugTrackNitroModule, BugTrackNitroOptions } from './module';
import type { CreateNitroBuildPluginManager } from './sourceMaps';

export type BugTrackNitroVitePluginOptions = Pick<BugTrackNitroOptions, 'serverConfigFile'>;

/**
 * The Vite plugins that set up BugTrack in a Nitro app (`nitro/vite`).
 *
 * Like without BugTrack, Vite's `build.sourcemap` decides the source maps of the client and Nitro's `sourcemap` those
 * of the server. So the BugTrack Vite plugin handles the client, and the BugTrack Nitro module the server: the same way
 * as with the Nitro CLI.
 */
export function bugtrackNitroVitePlugins(
  options: BugTrackNitroOptions,
  createBuildPluginManager: CreateNitroBuildPluginManager | undefined,
): VitePlugin[] {
  const nitroPlugin: VitePlugin & { nitro: BugTrackNitroModule } = {
    name: 'bugtrack-nitro',
    nitro: createBugTrackNitroModule(options, { installedBy: 'vite', createBuildPluginManager }),
  };

  // TODO(v12): Keep the BugTrack Vite plugin out of Nitro's environments with `sourcemaps.disable: true` too, like
  // with the options that replace it.
  if (resolveSourceMapsFeatures(options.sourcemaps).legacyDisable === true) {
    return [nitroPlugin];
  }

  return [nitroPlugin, bugtrackNitroSkipEnvironmentsVitePlugin()];
}

type PluginEnvironment = Parameters<NonNullable<VitePlugin['applyToEnvironment']>>[0];

/** The part of the `api` of `@bugtrack/bundler-plugins/vite`'s `bugtrack-vite-plugin` that this module calls. */
type BugTrackVitePluginApi = { skipEnvironment?: (predicate: (environment: PluginEnvironment) => boolean) => void };

const NITRO_ENVIRONMENT = 'nitro';

/** `nitro/vite` writes each service to `<buildDir>/vite/services/<name>` and bundles that output into its own. */
const NITRO_SERVICE_OUT_DIR = /[\\/]vite[\\/]services[\\/][^\\/]+[\\/]?$/;

/** The `nitro` environment, whose output is the server, and the services that Nitro bundles into it. */
function isNitroEnvironment(environment: PluginEnvironment): boolean {
  return (
    NITRO_ENVIRONMENT in environment.config.environments &&
    (environment.name === NITRO_ENVIRONMENT || NITRO_SERVICE_OUT_DIR.test(environment.config.build.outDir))
  );
}

/**
 * Keeps debug ID injection and the source map upload of the BugTrack Vite plugin out of Nitro's environments, because
 * the BugTrack Nitro module does both for the server output.
 */
function bugtrackNitroSkipEnvironmentsVitePlugin(): VitePlugin {
  return {
    name: 'bugtrack-nitro-skip-environments',
    apply: 'build',
    configResolved(config: { plugins: readonly { name: string; api?: unknown }[] }) {
      for (const plugin of config.plugins) {
        if (plugin.name === 'bugtrack-vite-plugin') {
          (plugin.api as BugTrackVitePluginApi | undefined)?.skipEnvironment?.(isNitroEnvironment);
        }
      }
    },
  };
}
